<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class HealthTest extends TestCase
{
    public function test_api_reports_database_readiness(): void
    {
        $this->getJson('/api/v1/health')->assertOk()->assertExactJson([
            'status' => 'ok', 'version' => 'v1',
        ]);
    }

    public function test_connection_failure_hides_internal_details(): void
    {
        DB::shouldReceive('select')->once()->andThrow(new \RuntimeException('internal'));
        $this->getJson('/api/v1/health')->assertStatus(503)
            ->assertExactJson(['status' => 'unavailable']);
    }

    public function test_unknown_api_route_returns_json(): void
    {
        $this->get('/api/v1/missing')->assertNotFound()->assertJsonStructure(['message']);
    }
}
