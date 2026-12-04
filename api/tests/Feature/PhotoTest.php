<?php

namespace Tests\Feature;

use App\Models\Photo;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class PhotoTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.gemini.key' => 'test-key', 'estudio.daily_limit' => 60]);
    }

    private function fakeGemini(): void
    {
        Http::fake(['generativelanguage.googleapis.com/*' => Http::response([
            'candidates' => [['content' => ['parts' => [
                ['inlineData' => ['mimeType' => 'image/jpeg', 'data' => base64_encode('fake-jpeg')]],
            ]]]],
        ])]);
    }

    private function generate(User $user, array $styles)
    {
        return $this->actingAs($user)->post('/api/photos', [
            'selfies' => [UploadedFile::fake()->image('selfie.jpg', 600, 800)],
            'styles' => $styles,
            'consent' => '1',
        ], ['Accept' => 'application/json']);
    }

    public function test_generates_photos_and_spends_credits(): void
    {
        $this->fakeGemini();
        $user = User::factory()->create(['credits' => 5]);

        $this->generate($user, ['linkedin', 'casual'])
            ->assertCreated()
            ->assertJsonCount(2, 'photos')
            ->assertJsonPath('user.credits', 3);

        $photo = Photo::first();
        $this->actingAs($user)->get("/api/photos/{$photo->id}/image")
            ->assertOk()->assertHeader('Content-Type', 'image/jpeg');
    }

    public function test_failed_styles_are_refunded(): void
    {
        Http::fake(['generativelanguage.googleapis.com/*' => Http::response(['error' => ['message' => 'boom']], 500)]);
        $user = User::factory()->create(['credits' => 5]);

        $this->generate($user, ['linkedin'])->assertStatus(502)->assertJsonPath('failed', ['linkedin']);
        $this->assertSame(5, $user->fresh()->credits);
    }

    public function test_requires_enough_credits(): void
    {
        $this->fakeGemini();
        $user = User::factory()->create(['credits' => 1]);

        $this->generate($user, ['linkedin', 'casual'])->assertStatus(402);
        Http::assertNothingSent();
    }

    public function test_requires_consent_and_valid_style(): void
    {
        $user = User::factory()->create(['credits' => 5]);

        $this->actingAs($user)->postJson('/api/photos', [
            'selfies' => [UploadedFile::fake()->image('selfie.jpg')],
            'styles' => ['nope'],
        ])->assertStatus(422)->assertJsonValidationErrors(['styles.0', 'consent']);
    }

    public function test_daily_limit_protects_budget(): void
    {
        $this->fakeGemini();
        config(['estudio.daily_limit' => 1]);
        $user = User::factory()->create(['credits' => 5]);

        $this->generate($user, ['linkedin', 'casual'])->assertStatus(429);
        $this->assertSame(5, $user->fresh()->credits);
    }

    public function test_cannot_see_other_users_photo(): void
    {
        $owner = User::factory()->create();
        $photo = $owner->photos()->create(['style' => 'linkedin', 'mime' => 'image/jpeg', 'image_base64' => 'eA==']);

        $this->actingAs(User::factory()->create())->getJson("/api/photos/{$photo->id}/image")->assertNotFound();
    }

    public function test_expired_photos_are_deleted(): void
    {
        $user = User::factory()->create();
        $old = $user->photos()->create(['style' => 'linkedin', 'mime' => 'image/jpeg', 'image_base64' => 'eA==']);
        $old->forceFill(['created_at' => now()->subHours(73)])->save();

        $this->actingAs($user)->getJson('/api/photos')->assertOk()->assertJsonCount(0, 'photos');
        $this->assertDatabaseMissing('photos', ['id' => $old->id]);
    }
}
