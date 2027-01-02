<?php

namespace App\Services;

use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class DashboardService
{
    // Each device replaces its previous snapshot. Retries never add sessions twice.
    public function sync(User $user, array $input): void
    {
        $device = $input['device'];
        unset($input['device']);
        DB::table('dashboard_sources')->upsert([[
            'user_id' => $user->id, 'device' => $device, 'summary' => json_encode($input, JSON_THROW_ON_ERROR),
            'created_at' => now(), 'updated_at' => now(),
        ]], ['user_id', 'device'], ['summary', 'updated_at']);
    }

    public function overview(User $user, string $day): array
    {
        $profile = $user->profile;
        abort_unless($profile, 409, 'Lengkapi profil terlebih dahulu.');
        $today = CarbonImmutable::parse($day, 'UTC');
        $start = $today->startOfWeek(CarbonImmutable::MONDAY);
        $days = [];
        $nutrition = array_fill_keys(['calories', 'protein', 'carbs', 'fat', 'water_ml'], 0);
        $weight = $recent = null;
        $total = 0;
        foreach (DB::table('dashboard_sources')->where('user_id', $user->id)->cursor() as $source) {
            $summary = json_decode($source->summary, true, 512, JSON_THROW_ON_ERROR);
            foreach ($summary['activity'] as $row) {
                $date = $row['day'];
                if ($date > $day) {
                    continue;
                }
                $days[$date] ??= ['count' => 0, 'seconds' => 0];
                $days[$date]['count'] += $row['count'];
                $days[$date]['seconds'] += $row['seconds'];
                $total += $row['seconds'];
            }
            if ($summary['day'] === $day) {
                foreach ($nutrition as $key => $value) {
                    $nutrition[$key] += $summary['nutrition'][$key];
                }
            }
            $last = $summary['recent'] ?? null;
            if ($last && $last['day'] <= $day && (! $recent || $last['finished_at'] > $recent['finished_at'])) {
                $recent = $last;
            }
            $entry = $summary['weight'] ?? null;
            if ($entry && $entry['day'] <= $day && (! $weight || [$entry['day'], $entry['created_at']] > [$weight['day'], $weight['created_at']])) {
                $weight = $entry;
            }
        }
        $week = [];
        for ($i = 0; $i < 7; $i++) {
            $date = $start->addDays($i)->toDateString();
            $week[] = ['day' => $date] + ($days[$date] ?? ['count' => 0, 'seconds' => 0]);
        }
        $cursor = isset($days[$day]) ? $today : $today->subDay();
        $streak = 0;
        while (isset($days[$cursor->toDateString()])) {
            $streak++;
            $cursor = $cursor->subDay();
        }

        // Synced meals are shared across devices. Only water remains per device.
        $journal = app(NutritionService::class);
        if ($journal->meals($user)->where('logged_on', $day)->exists()) {
            $nutrition = $journal->totals($journal->entries($user, $day)) + ['water_ml' => $nutrition['water_ml']];
        }

        return [
            'day' => $day, 'name' => $user->name, 'goal' => $profile->goal,
            'week' => $week, 'active_days' => count(array_filter(array_column($week, 'count'))),
            'target_days' => $profile->workout_days, 'sessions' => array_sum(array_column($week, 'count')),
            'weekly_seconds' => array_sum(array_column($week, 'seconds')), 'total_seconds' => $total,
            'streak' => $streak, 'recent' => $recent, 'weight_kg' => $weight['kg'] ?? $profile->weight_kg,
            'weighed_on' => $weight['day'] ?? null, 'target_weight_kg' => $profile->target_weight_kg,
            'nutrition' => array_map(fn ($v) => round($v, 2), $nutrition),
            'targets' => ['calories' => $profile->calorie_target, 'protein' => $profile->protein_target,
                'carbs' => $profile->carb_target, 'fat' => $profile->fat_target],
        ];
    }
}
