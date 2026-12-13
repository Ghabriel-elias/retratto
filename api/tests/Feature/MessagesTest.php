<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MessagesTest extends TestCase
{
    use RefreshDatabase;

    public function test_errors_come_back_in_portuguese(): void
    {
        User::factory()->create(['email' => 'ana@example.com']);

        $this->postJson('/api/register', ['name' => 'Ana', 'email' => 'ana@example.com', 'password' => 'curta'])
            ->assertStatus(422)
            ->assertJsonPath('errors.email.0', 'Já existe uma conta com este e-mail.')
            ->assertJsonPath('errors.password.0', 'A senha precisa ter pelo menos 8 caracteres.');

        $this->postJson('/api/register', ['name' => '', 'email' => 'x', 'password' => ''])
            ->assertJsonPath('errors.name.0', 'Preencha o nome.')
            ->assertJsonPath('errors.email.0', 'Digite um e-mail válido.');

        $this->getJson('/api/me')->assertStatus(401)->assertJsonPath('message', 'Sua sessão expirou. Entre de novo.');
    }

    public function test_a_guest_gets_a_401_even_without_asking_for_json(): void
    {
        $this->get('/api/me')->assertUnauthorized()->assertJsonPath('message', 'Sua sessão expirou. Entre de novo.');
    }
}
