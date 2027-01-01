<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProfileRequest;
use App\Http\Resources\AccountResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProfileController extends Controller
{
    public function show(Request $request): AccountResource
    {
        return new AccountResource($request->user());
    }

    public function update(ProfileRequest $request): AccountResource
    {
        $user = $request->user();
        DB::transaction(function () use ($user, $request) {
            $user->update($request->safe()->only('name'));
            $user->profile()->updateOrCreate([], $request->safe()->except('name'));
        });

        return new AccountResource($user->refresh());
    }
}
