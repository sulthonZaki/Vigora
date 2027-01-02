<?php

namespace App\Http\Controllers;

use App\Services\NutritionService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

class NutritionController extends Controller
{
    private const DAY = 'required|date_format:Y-m-d|after_or_equal:1900-01-01|before_or_equal:tomorrow';

    private const ID = 'required|string|alpha_dash:ascii|max:100';

    private const GOALS = ['calorie_target', 'protein_target', 'carb_target', 'fat_target'];

    public function __construct(private NutritionService $journal) {}

    public function foods(Request $request, ?int $id = null)
    {
        $q = $request->validate(['q' => 'nullable|string|max:100'])['q'] ?? '';
        $foods = collect(File::json(database_path('foods.json')))->filter(fn ($r) => $id !== null ? $r[0] === $id : mb_stripos($r[1], $q) !== false)->map(fn ($r) => array_combine(['id', 'food_name', 'calories', 'protein_g', 'carbs_g', 'fat_g'], $r) + ['serving_label' => '100 g'])->values();
        abort_if($id !== null && $foods->isEmpty(), 404);

        return ['data' => $id === null ? $foods : $foods->first()];
    }

    public function goals(Request $request)
    {
        $profile = $request->user()->profile;
        abort_unless($profile, 409);
        if ($request->isMethod('put')) {
            $profile->update($request->validate(['calorie_target' => 'required|numeric|gt:0|max:100000', 'protein_target' => 'required|numeric|between:0,10000', 'carb_target' => 'required|numeric|between:0,10000', 'fat_target' => 'required|numeric|between:0,10000']));
            $profile->refresh();
        }

        return ['data' => $profile->only(self::GOALS)];
    }

    public function index(Request $request)
    {
        $day = $request->validate(['day' => 'sometimes|'.self::DAY])['day'] ?? null;

        return ['data' => $this->journal->entries($request->user(), $day)];
    }

    public function daily(Request $request)
    {
        $day = $request->validate(['day' => self::DAY])['day'];
        $items = $this->journal->entries($request->user(), $day);
        $totals = $this->journal->totals($items);
        $goals = $request->user()->profile?->only(self::GOALS);

        return ['data' => ['entries' => $items, 'totals' => $totals, 'goals' => $goals, 'remaining' => isset($goals['calorie_target']) ? round($goals['calorie_target'] - $totals['calories'], 2) : null]];
    }

    private function rules(): array
    {
        return ['id' => self::ID, 'logged_on' => self::DAY, 'created_at' => 'required|string|max:40|date', 'category' => 'required|in:breakfast,lunch,dinner,snack,other', 'food_name' => 'required|string|max:160', 'serving_label' => 'required|string|max:100', 'servings' => 'required|numeric|between:0.001,1000', 'calories' => 'required|numeric|gt:0|max:100000', 'protein_g' => 'required|numeric|between:0,10000', 'carbs_g' => 'required|numeric|between:0,10000', 'fat_g' => 'required|numeric|between:0,10000'];
    }

    public function store(Request $request, ?string $id = null)
    {
        if ($id !== null) {
            $request->merge(['id' => $id]);
        }
        $entry = $request->validate($this->rules());
        $this->journal->save($request->user(), $entry, $id !== null);

        return response()->noContent();
    }

    public function destroy(Request $request, string $id)
    {
        $this->journal->meals($request->user())->where('client_id', $id)->update(['payload' => null, 'updated_at' => now()]);

        return response()->noContent();
    }

    public function sync(Request $request)
    {
        $rules = ['entries' => 'present|array|max:100', 'entries.*' => 'array:'.implode(',', array_keys($this->rules())), 'removed' => 'present|array|max:100', 'removed.*' => self::ID];
        foreach ($this->rules() as $key => $rule) {
            $rules['entries.*.'.$key] = $rule;
        }
        $input = $request->validate($rules);
        $user = $request->user();
        DB::transaction(function () use ($user, $input) {
            $user->newQuery()->whereKey($user->id)->lockForUpdate()->first();
            foreach ($input['entries'] as $entry) {
                $this->journal->save($user, $entry);
            }
            $this->journal->meals($user)->whereIn('client_id', $input['removed'])->update(['payload' => null, 'updated_at' => now()]);
        });

        return response()->noContent();
    }
}
