<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class EnsureSchema extends Command
{
    protected $signature = 'app:ensure-schema';

    protected $description = 'Creates the Postgres schema set in DB_SCHEMA, so the app can share a database with other projects.';

    public function handle(): int
    {
        $schema = config('database.connections.pgsql.search_path', 'public');
        if (DB::getDriverName() !== 'pgsql' || $schema === 'public') {
            return self::SUCCESS;
        }
        if (! preg_match('/^[a-z_][a-z0-9_]*$/', $schema)) {
            $this->error('Invalid DB_SCHEMA.');

            return self::FAILURE;
        }

        DB::statement("CREATE SCHEMA IF NOT EXISTS \"$schema\"");
        $this->info("Schema $schema ready.");

        return self::SUCCESS;
    }
}
