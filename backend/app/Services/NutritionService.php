<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;

class NutritionService
{
    public function meals(User $user)
    {
        return DB::table('meals')->where('user_id', $user->id);
    }

    public function entries(User $user, ?string $day = null)
    {
        return $this->meals($user)->when($day, fn ($query) => $query->where('logged_on', $day))->whereNotNull('payload')->orderByDesc('logged_on')->orderByDesc('id')->pluck('payload')->map(fn ($p) => json_decode($p, true, 512, JSON_THROW_ON_ERROR));
    }

    public function totals(iterable $items): array
    {
        $result = ['calories' => 0, 'protein' => 0, 'carbs' => 0, 'fat' => 0];
        foreach ($items as $item) {
            foreach (['calories' => 'calories', 'protein' => 'protein_g', 'carbs' => 'carbs_g', 'fat' => 'fat_g'] as $key => $field) {
                $result[$key] += $item[$field] * $item['servings'];
            }
        }

        return array_map(fn ($v) => round($v, 2), $result);
    }

    // A null payload remembers deletions, even after a retry from an offline phone.
    public function save(User $user, array $entry, bool $requireExisting = false): void
    {
        $query = $this->meals($user)->where('client_id', $entry['id']);
        $existing = $query->first();
        if ($requireExisting) {
            abort_unless($existing?->payload, 404);
        }
        if ($existing && ! $existing->payload) {
            return;
        }
        abort_if($existing && $existing->logged_on !== $entry['logged_on'], 409);
        foreach (['servings', 'calories', 'protein_g', 'carbs_g', 'fat_g'] as $field) {
            $entry[$field] = (float) $entry[$field];
        }
        $data = ['payload' => json_encode($entry, JSON_THROW_ON_ERROR), 'updated_at' => now()];
        if ($existing) {
            $query->whereNotNull('payload')->update($data);
        } else {
            DB::table('meals')->insert($data + ['user_id' => $user->id, 'client_id' => $entry['id'], 'logged_on' => $entry['logged_on'], 'created_at' => now()]);
        }
    }
}
