<?php

namespace Tests\Feature;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class ClientIpTest extends TestCase
{
    public function test_the_visitor_ip_is_read_through_cloudflare_and_render(): void
    {
        Route::get('/_ip', fn (Request $r) => $r->ip());

        // What production sends: visitor, Cloudflare, Render's internal proxy (REMOTE_ADDR is Render's balancer).
        $this->withServerVariables(['REMOTE_ADDR' => '10.20.30.40'])
            ->withHeader('X-Forwarded-For', '200.150.10.5, 162.158.90.1, 10.1.2.3')
            ->get('/_ip')->assertSeeText('200.150.10.5');

        // A visitor faking the header only adds entries on the left, which are never reached.
        $this->withServerVariables(['REMOTE_ADDR' => '10.20.30.40'])
            ->withHeader('X-Forwarded-For', '1.1.1.1, 200.150.10.5, 162.158.90.1, 10.1.2.3')
            ->get('/_ip')->assertSeeText('200.150.10.5');
    }
}
