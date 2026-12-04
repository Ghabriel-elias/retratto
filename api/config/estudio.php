<?php

$identity = 'Use the person in the reference photos. Keep the face exactly the same person: same facial features, '
    .'face shape, body weight, skin tone, eye shape, facial hair and the same hair texture, color and length. '
    .'Do not slim the face, do not make the person younger or older, do not change the hairstyle. '
    .'Photorealistic, natural skin texture, looks like a real photo taken by a professional photographer, '
    .'not a painting or 3D render.';

return [

    // Free photos every new account gets (there is no payment yet).
    'free_credits' => (int) env('FREE_CREDITS', 5),

    // Safety cap on photos generated per day across all users, to protect the AI budget.
    'daily_limit' => (int) env('DAILY_GENERATION_LIMIT', 60),

    // Generated photos are deleted after this many hours (LGPD: keep personal data only as long as needed).
    'retention_hours' => (int) env('PHOTO_RETENTION_HOURS', 72),

    'max_selfies' => 3,

    'identity_prompt' => $identity,

    'styles' => [
        'linkedin' => [
            'name' => 'LinkedIn',
            'description' => 'Blazer, fundo cinza de estúdio, luz suave.',
            'prompt' => 'Professional corporate headshot for LinkedIn. Navy blazer over a white shirt, soft neutral gray '
                .'studio background, soft key light, slight confident smile, chest-up framing, eyes looking at the camera.',
        ],
        '3x4' => [
            'name' => 'Foto 3x4',
            'description' => 'Fundo branco, de frente. Para currículo e crachá.',
            'prompt' => 'ID style photo (3x4). Plain pure white background, frontal pose, neutral expression with mouth '
                .'closed, eyes open looking straight at the camera, even lighting with no shadows on the background, '
                .'head and top of shoulders, dark crew-neck t-shirt.',
        ],
        'formatura' => [
            'name' => 'Formatura',
            'description' => 'Beca, faixa colorida e diploma na mão.',
            'prompt' => 'Graduation portrait. Black graduation gown with a colored sash, holding a rolled diploma, warm '
                .'studio lighting, elegant blurred background, proud smile, waist-up framing.',
        ],
        'casual' => [
            'name' => 'Casual',
            'description' => 'Café ao ar livre, luz de fim de tarde.',
            'prompt' => 'Casual professional portrait outdoors in a modern café terrace, natural golden-hour light, '
                .'light linen shirt, relaxed genuine smile, shallow depth of field.',
        ],
        'estudio' => [
            'name' => 'Estúdio',
            'description' => 'Fundo escuro, luz dramática, estilo revista.',
            'prompt' => 'Editorial studio portrait, dark charcoal background, dramatic Rembrandt lighting, black '
                .'turtleneck, serious confident expression, chest-up framing.',
        ],
    ],

];
