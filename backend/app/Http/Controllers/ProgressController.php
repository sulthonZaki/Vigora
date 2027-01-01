<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProgressRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class ProgressController extends Controller
{
    public function overview(Request $request)
    {
        $entries = DB::table('progress_entries')->where('user_id', $request->user()->id)->orderByDesc('day')->get();

        return ['entries' => $entries->whereNotNull('payload')->map(fn ($entry) => json_decode($entry->payload, true))->values(),
            'removed' => $entries->whereNull('payload')->pluck('client_id')];
    }

    public function sync(ProgressRequest $request)
    {
        $data = $request->validated();
        $owner = $request->user()->id;
        // Entries are immutable. A deletion marker prevents an offline device from resurrecting a record.
        DB::transaction(function () use ($data, $owner) {
            foreach ($data['entries'] as $row) {
                DB::table('progress_entries')->insertOrIgnore(['user_id' => $owner, 'client_id' => $row['id'],
                    'kind' => $row['kind'], 'day' => $row['day'], 'payload' => json_encode($row, JSON_THROW_ON_ERROR),
                    'created_at' => now(), 'updated_at' => now()]);
            }
            foreach ($data['removed'] as $id) {
                DB::table('progress_entries')->upsert([['user_id' => $owner, 'client_id' => $id, 'kind' => 'deleted',
                    'day' => null, 'payload' => null, 'created_at' => now(), 'updated_at' => now()]], ['user_id', 'client_id'], ['kind', 'payload', 'day', 'updated_at']);
            }
        });

        return $this->overview($request);
    }

    private function photosFor(Request $request)
    {
        return DB::table('progress_photos')->where('user_id', $request->user()->id);
    }

    public function photos(Request $request)
    {
        return ['data' => $this->photosFor($request)->orderByDesc('day')->orderByDesc('id')->get(['id', 'day'])];
    }

    public function upload(Request $request)
    {
        $data = $request->validate(['day' => 'required|date_format:Y-m-d', 'photo' => 'required|file|image|mimes:jpg,jpeg,png,webp|max:5120|dimensions:max_width=8192,max_height=8192']);
        $path = $data['photo']->store('progress', 'local');
        abort_unless($path, 503);
        try {
            $id = DB::table('progress_photos')->insertGetId(['user_id' => $request->user()->id, 'path' => $path, 'day' => $data['day'], 'created_at' => now(), 'updated_at' => now()]);
        } catch (\Throwable $error) {
            Storage::disk('local')->delete($path);
            throw $error;
        }

        return response()->json(['id' => $id, 'day' => $data['day']], 201);
    }

    public function view(Request $request, int $id)
    {
        $path = $this->photosFor($request)->where('id', $id)->value('path');
        abort_unless($path && Storage::disk('local')->exists($path), 404);

        return Storage::disk('local')->response($path, null, ['Cache-Control' => 'private, no-store', 'X-Content-Type-Options' => 'nosniff']);
    }

    public function remove(Request $request, int $id)
    {
        $row = $this->photosFor($request)->where('id', $id);
        $path = $row->value('path');
        abort_unless($path, 404);
        abort_unless(Storage::disk('local')->delete($path), 503);
        $row->delete();

        return response()->noContent();
    }
}
