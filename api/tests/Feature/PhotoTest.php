<?php

namespace Tests\Feature;

use App\Mail\AiAlert;
use App\Mail\UsageAlert;
use App\Models\Photo;
use App\Models\User;
use App\Support\DailyUsage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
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

        $this->generate($user, [['occasion' => 'linkedin'], ['occasion' => 'casual']])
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

        $this->generate($user, [['occasion' => 'linkedin']])->assertStatus(502)->assertJsonPath('failed', ['LinkedIn · Cinza de estúdio · Blazer']);
        $this->assertSame(5, $user->fresh()->credits);
    }

    public function test_requires_enough_credits(): void
    {
        $this->fakeGemini();
        $user = User::factory()->create(['credits' => 1]);

        $this->generate($user, [['occasion' => 'linkedin'], ['occasion' => 'casual']])->assertStatus(402);
        Http::assertNothingSent();
    }

    public function test_requires_consent_and_valid_style(): void
    {
        $user = User::factory()->create(['credits' => 5]);

        $this->actingAs($user)->postJson('/api/photos', [
            'selfies' => [UploadedFile::fake()->image('selfie.jpg')],
            'styles' => [['occasion' => 'nope']],
        ])->assertStatus(422)->assertJsonValidationErrors(['styles.0.occasion', 'consent']);
    }

    public function test_emails_once_when_the_day_passes_80_percent_of_the_limit(): void
    {
        Mail::fake();
        $this->fakeGemini();
        config(['estudio.daily_limit' => 5, 'estudio.alert_email' => 'owner@example.com']);
        $user = User::factory()->create(['credits' => 10]);

        $this->generate($user, array_fill(0, 3, ['occasion' => 'linkedin']))->assertCreated();
        Mail::assertNothingSent();

        $this->generate($user, [['occasion' => 'linkedin']])->assertCreated();
        Mail::assertSent(UsageAlert::class, fn (UsageAlert $m) => $m->hasTo('owner@example.com') && $m->used === 4 && ! $m->blocked);

        $this->generate($user, [['occasion' => 'linkedin']])->assertCreated();
        Mail::assertSentCount(1);
    }

    public function test_emails_when_an_order_is_turned_away_by_the_limit(): void
    {
        Mail::fake();
        config(['estudio.daily_limit' => 1, 'estudio.alert_email' => 'owner@example.com']);
        $user = User::factory()->create(['credits' => 5]);

        $this->generate($user, [['occasion' => 'linkedin'], ['occasion' => 'casual']])->assertStatus(429);

        Mail::assertSent(UsageAlert::class, fn (UsageAlert $m) => $m->blocked);
    }

    public function test_emails_once_a_day_when_gemini_refuses(): void
    {
        Mail::fake();
        config(['estudio.alert_email' => 'owner@example.com']);
        Http::fake(['generativelanguage.googleapis.com/*' => Http::response(['error' => ['code' => 429, 'message' => 'Your prepayment credits are depleted.']], 429)]);
        $user = User::factory()->create(['credits' => 5]);

        $this->generate($user, [['occasion' => 'linkedin']])->assertStatus(502);
        $this->generate($user, [['occasion' => 'casual']])->assertStatus(502);

        Mail::assertSent(AiAlert::class, fn (AiAlert $m) => $m->status === 429 && str_contains($m->detail, 'depleted'));
        Mail::assertSentCount(1);
        $this->assertSame(5, $user->fresh()->credits);
    }

    public function test_daily_limit_protects_budget(): void
    {
        $this->fakeGemini();
        config(['estudio.daily_limit' => 1]);
        $user = User::factory()->create(['credits' => 5]);

        $this->generate($user, [['occasion' => 'linkedin'], ['occasion' => 'casual']])->assertStatus(429);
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

    public function test_combination_is_built_into_the_prompt_and_label(): void
    {
        $this->fakeGemini();
        $user = User::factory()->create(['credits' => 5]);

        $this->generate($user, [['occasion' => 'linkedin', 'background' => 'escritorio', 'outfit' => 'terno', 'expression' => 'serio']])
            ->assertCreated()
            ->assertJsonPath('photos.0.style', 'linkedin')
            ->assertJsonPath('photos.0.label', 'LinkedIn · Escritório · Terno');

        Http::assertSent(fn ($request) => str_contains($request->body(), 'dark charcoal suit')
            && str_contains($request->body(), 'modern office')
            && str_contains($request->body(), 'serious, confident'));
        $this->assertSame('linkedin:escritorio:terno:serio', Photo::first()->style);
    }

    public function test_same_combination_twice_makes_two_photos(): void
    {
        $this->fakeGemini();
        $user = User::factory()->create(['credits' => 5]);

        $this->generate($user, [['occasion' => 'casual'], ['occasion' => 'casual']])
            ->assertCreated()
            ->assertJsonCount(2, 'photos')
            ->assertJsonPath('user.credits', 3);
    }

    public function test_rejects_an_option_the_occasion_does_not_offer(): void
    {
        $this->fakeGemini();
        $user = User::factory()->create(['credits' => 5]);

        // A 3x4 photo always has a white background.
        $this->generate($user, [['occasion' => '3x4', 'background' => 'escritorio']])
            ->assertStatus(422)->assertJsonValidationErrors(['styles.0']);
        $this->assertSame(5, $user->fresh()->credits);
        Http::assertNothingSent();
    }

    public function test_limits_photos_per_order(): void
    {
        $user = User::factory()->create(['credits' => 20]);

        $this->generate($user, array_fill(0, 11, ['occasion' => 'linkedin']))
            ->assertStatus(422)->assertJsonValidationErrors(['styles']);
    }

    public function test_lists_the_style_catalog(): void
    {
        $this->getJson('/api/styles')
            ->assertOk()
            ->assertJsonPath('max_per_order', 10)
            ->assertJsonPath('occasions.0.id', 'linkedin')
            ->assertJsonPath('backgrounds.escritorio.name', 'Escritório');
    }

    public function test_old_photos_keep_a_readable_label(): void
    {
        $user = User::factory()->create();
        $user->photos()->create(['style' => 'formatura', 'mime' => 'image/jpeg', 'image_base64' => 'eA==']);

        $this->actingAs($user)->getJson('/api/photos')->assertJsonPath('photos.0.label', 'Formatura');
    }

    public function test_every_occasion_option_exists_in_the_catalog(): void
    {
        foreach (config('estudio.occasions') as $id => $occasion) {
            foreach (['backgrounds', 'outfits', 'expressions'] as $group) {
                $this->assertNotEmpty($occasion[$group], "$id has no $group");
                foreach ($occasion[$group] as $option) {
                    $this->assertNotNull(config("estudio.$group.$option"), "$id uses unknown $group option $option");
                }
            }
        }
    }

    public function test_when_every_photo_fails_the_answer_says_the_credits_came_back(): void
    {
        Http::fake(['generativelanguage.googleapis.com/*' => Http::response(['error' => ['message' => 'boom']], 500)]);
        $user = User::factory()->create(['credits' => 2]);

        $this->generate($user, [['occasion' => 'linkedin'], ['occasion' => 'casual']])->assertStatus(502)
            ->assertJsonPath('message', 'Não conseguimos gerar as fotos agora. Seus créditos foram devolvidos; tente de novo em alguns minutos.');
        $this->assertSame(2, $user->fresh()->credits);
    }

    public function test_credits_come_back_when_generation_breaks_unexpectedly(): void
    {
        config(['services.gemini.key' => null]);
        $user = User::factory()->create(['credits' => 3]);

        $this->generate($user, [['occasion' => 'linkedin'], ['occasion' => 'casual']])->assertStatus(502)->assertJsonCount(2, 'failed');
        $this->assertSame(3, $user->fresh()->credits);
    }

    public function test_deleting_photos_does_not_free_slots_of_the_daily_limit(): void
    {
        $this->fakeGemini();
        config(['estudio.daily_limit' => 2]);
        $user = User::factory()->create(['credits' => 5]);

        $ids = $this->generate($user, [['occasion' => 'linkedin'], ['occasion' => 'casual']])->assertCreated()->json('photos.*.id');
        foreach ($ids as $id) {
            $this->actingAs($user)->deleteJson("/api/photos/$id")->assertSuccessful();
        }

        $this->generate($user, [['occasion' => 'linkedin']])->assertStatus(429);
        $this->assertSame(3, $user->fresh()->credits);
    }

    public function test_photos_that_fail_give_their_daily_slots_back(): void
    {
        Http::fake(['generativelanguage.googleapis.com/*' => Http::response(['error' => ['message' => 'boom']], 500)]);
        config(['estudio.daily_limit' => 1]);
        $user = User::factory()->create(['credits' => 2]);

        $this->generate($user, [['occasion' => 'linkedin']])->assertStatus(502);
        $this->assertSame(0, DailyUsage::today());
    }
}
