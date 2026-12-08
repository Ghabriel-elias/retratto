<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['user_id', 'email_hash', 'ip_hash', 'device_hash'])]
class FreeGrant extends Model {}
