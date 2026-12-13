<?php

$identity = 'Use the person in the reference photos. Keep the face exactly the same person: same facial features, '
    .'face shape, body weight, skin tone, eye shape, facial hair and the same hair texture, color and length. '
    .'Do not slim the face, do not make the person younger or older, do not change the hairstyle. '
    .'Photorealistic, natural skin texture, looks like a real photo taken by a professional photographer, '
    .'not a painting or 3D render.';

return [

    // Photos a new account gets once its e-mail is confirmed, and how long one IP stays used up after a free photo.
    'free_credits' => (int) env('FREE_CREDITS', 1),
    'free_ip_days' => (int) env('FREE_IP_DAYS', 30),

    // Safety cap on photos generated per day across all users, to protect the AI budget.
    'daily_limit' => (int) env('DAILY_GENERATION_LIMIT', 60),

    // Who gets an e-mail when the day passes 80% of that limit or an order is turned away by it.
    'alert_email' => env('ALERT_EMAIL', env('MAIL_FROM_ADDRESS')),

    // Generated photos are deleted after this many hours (LGPD: keep personal data only as long as needed).
    'retention_hours' => (int) env('PHOTO_RETENTION_HOURS', 48),

    'max_selfies' => 3,

    'identity_prompt' => $identity,

    // Safety cap on photos generated in one request (each photo is one credit). Matches the biggest package,
    // so in practice the balance is the only limit people see.
    'max_per_order' => 10,

    // Credits sold by Pix (Mercado Pago). One credit is one finished photo. Prices in cents (BRL).
    'packages' => [
        'pack-5' => ['name' => '5 fotos', 'credits' => 5, 'price' => 1000],
        'pack-10' => ['name' => '10 fotos', 'credits' => 10, 'price' => 1500],
    ],

    // Minutes a Pix code stays payable.
    'pix_minutes' => 30,

    // A photo is an occasion combined with a background, an outfit and an expression. Each occasion lists the
    // options that make sense for it; the first of each list is its default. The prompt is built from the parts.
    'occasions' => [
        'linkedin' => [
            'name' => 'LinkedIn',
            'description' => 'Perfil profissional e currículo.',
            'prompt' => 'Professional corporate headshot for LinkedIn. Soft key light, chest-up framing, eyes looking at the camera.',
            'backgrounds' => ['cinza', 'escritorio', 'azul', 'branco', 'cidade', 'biblioteca', 'tijolo'],
            'outfits' => ['blazer', 'terno', 'camisa', 'blusa', 'sueter'],
            'expressions' => ['sorriso-leve', 'sorriso', 'serio'],
        ],
        '3x4' => [
            'name' => 'Foto 3x4',
            'description' => 'Crachá, cadastro e currículo.',
            'prompt' => 'ID style photo (3x4). Frontal pose, eyes open looking straight at the camera, even lighting with '
                .'no shadows on the background, head and top of shoulders.',
            'backgrounds' => ['branco'],
            'outfits' => ['camiseta', 'camisa', 'blazer', 'blusa'],
            'expressions' => ['neutro', 'sorriso-leve'],
        ],
        'formatura' => [
            'name' => 'Formatura',
            'description' => 'Beca, faixa e diploma.',
            'prompt' => 'Graduation portrait holding a rolled diploma, warm flattering light, waist-up framing.',
            'backgrounds' => ['auditorio', 'escuro', 'ar-livre', 'biblioteca'],
            'outfits' => ['beca-vermelha', 'beca-azul', 'beca-verde', 'beca-amarela', 'beca-roxa', 'beca-branca'],
            'expressions' => ['sorriso', 'sorriso-leve'],
        ],
        'casual' => [
            'name' => 'Casual',
            'description' => 'Redes sociais e sites.',
            'prompt' => 'Casual portrait in natural light, relaxed pose, shallow depth of field, chest-up framing.',
            'backgrounds' => ['cafe', 'ar-livre', 'cidade', 'tijolo'],
            'outfits' => ['linho', 'camiseta', 'jaqueta-jeans', 'sueter', 'camisa'],
            'expressions' => ['sorriso', 'sorriso-leve'],
        ],
        'estudio' => [
            'name' => 'Estúdio',
            'description' => 'Retrato com cara de revista.',
            'prompt' => 'Editorial studio portrait with dramatic Rembrandt lighting, magazine look, chest-up framing.',
            'backgrounds' => ['escuro', 'cinza', 'azul', 'branco'],
            'outfits' => ['gola-alta', 'terno', 'blazer', 'camiseta', 'blusa'],
            'expressions' => ['serio', 'sorriso-leve'],
        ],
        'saude' => [
            'name' => 'Saúde',
            'description' => 'Médicos, dentistas, psicólogos e afins.',
            'prompt' => 'Professional healthcare portrait, bright soft lighting, chest-up framing, warm and trustworthy look.',
            'backgrounds' => ['consultorio', 'branco', 'cinza', 'azul'],
            'outfits' => ['jaleco', 'pijama-cirurgico'],
            'expressions' => ['sorriso', 'sorriso-leve'],
        ],
        'advocacia' => [
            'name' => 'Advocacia',
            'description' => 'Advogados, contadores e consultores.',
            'prompt' => 'Professional portrait of a lawyer, polished and authoritative, soft key light, chest-up framing.',
            'backgrounds' => ['biblioteca-juridica', 'escritorio', 'sala-reuniao', 'cinza'],
            'outfits' => ['terno', 'blazer', 'camisa'],
            'expressions' => ['sorriso-leve', 'serio'],
        ],
        'imoveis' => [
            'name' => 'Imóveis',
            'description' => 'Corretores, para portais e redes sociais.',
            'prompt' => 'Friendly professional real estate agent portrait, bright natural light, chest-up framing.',
            'backgrounds' => ['apartamento', 'predio', 'cidade', 'ar-livre'],
            'outfits' => ['blazer', 'camisa', 'polo'],
            'expressions' => ['sorriso', 'sorriso-leve'],
        ],
        'beleza' => [
            'name' => 'Beleza',
            'description' => 'Cabeleireiros, esteticistas e maquiadores.',
            'prompt' => 'Professional portrait of a beauty professional, soft flattering light, chest-up framing, polished look.',
            'backgrounds' => ['salao', 'espelho', 'parede-clara'],
            'outfits' => ['avental-salao', 'jaleco-estetica', 'blusa'],
            'expressions' => ['sorriso', 'sorriso-leve'],
        ],
        'palestra' => [
            'name' => 'Palestra',
            'description' => 'Palestrantes e autores: bio de evento e capa de livro.',
            'prompt' => 'Confident speaker or author portrait, editorial light, chest-up framing.',
            'backgrounds' => ['palco', 'estante', 'escuro', 'cinza'],
            'outfits' => ['blazer', 'gola-alta', 'camisa'],
            'expressions' => ['sorriso-leve', 'sorriso', 'serio'],
        ],
        'tecnologia' => [
            'name' => 'Tecnologia',
            'description' => 'Devs, designers e gente de startup.',
            'prompt' => 'Modern tech professional portrait, natural soft light, relaxed but professional, chest-up framing.',
            'backgrounds' => ['escritorio-tech', 'tijolo', 'cinza'],
            'outfits' => ['camiseta', 'moletom', 'camisa'],
            'expressions' => ['sorriso', 'sorriso-leve'],
        ],
        'gastronomia' => [
            'name' => 'Gastronomia',
            'description' => 'Chefs, confeiteiros e donos de restaurante.',
            'prompt' => 'Professional chef portrait, warm light, chest-up framing.',
            'backgrounds' => ['cozinha', 'padaria', 'escuro'],
            'outfits' => ['dolma', 'avental-cozinha'],
            'expressions' => ['sorriso', 'sorriso-leve'],
        ],
        'educacao' => [
            'name' => 'Educação',
            'description' => 'Professores, tutores e pesquisadores.',
            'prompt' => 'Friendly teacher portrait, bright soft light, chest-up framing, approachable look.',
            'backgrounds' => ['sala-aula', 'biblioteca', 'estante', 'ar-livre'],
            'outfits' => ['blazer', 'camisa', 'sueter', 'blusa'],
            'expressions' => ['sorriso', 'sorriso-leve'],
        ],
        'fitness' => [
            'name' => 'Fitness',
            'description' => 'Personal trainers, nutricionistas e atletas.',
            'prompt' => 'Fitness professional portrait, energetic, crisp light, waist-up framing, athletic posture.',
            'backgrounds' => ['academia', 'ar-livre', 'cinza'],
            'outfits' => ['esportiva', 'agasalho'],
            'expressions' => ['sorriso', 'serio'],
        ],
        'agro' => [
            'name' => 'Agro',
            'description' => 'Produtores, agrônomos e técnicos do campo.',
            'prompt' => 'Agribusiness professional portrait outdoors, natural daylight, chest-up framing.',
            'backgrounds' => ['lavoura', 'fazenda', 'curral'],
            'outfits' => ['xadrez', 'chapeu', 'colete'],
            'expressions' => ['sorriso', 'sorriso-leve'],
        ],
    ],

    'backgrounds' => [
        'cinza' => ['name' => 'Cinza de estúdio', 'prompt' => 'soft neutral gray studio backdrop'],
        'branco' => ['name' => 'Branco', 'prompt' => 'plain pure white background'],
        'azul' => ['name' => 'Azul', 'prompt' => 'smooth deep blue studio backdrop'],
        'escuro' => ['name' => 'Escuro', 'prompt' => 'dark charcoal studio backdrop'],
        'escritorio' => ['name' => 'Escritório', 'prompt' => 'softly blurred modern office with glass walls and plants'],
        'cidade' => ['name' => 'Cidade', 'prompt' => 'softly blurred city street with modern buildings'],
        'biblioteca' => ['name' => 'Biblioteca', 'prompt' => 'softly blurred library with wooden bookshelves'],
        'tijolo' => ['name' => 'Parede de tijolos', 'prompt' => 'exposed red brick wall, slightly out of focus'],
        'cafe' => ['name' => 'Café', 'prompt' => 'softly blurred modern café terrace in golden-hour light'],
        'ar-livre' => ['name' => 'Ao ar livre', 'prompt' => 'softly blurred green park with trees in natural daylight'],
        'auditorio' => ['name' => 'Salão de formatura', 'prompt' => 'elegant blurred ceremony hall with warm lights'],
        'consultorio' => ['name' => 'Consultório', 'prompt' => 'softly blurred bright, clean clinic office'],
        'biblioteca-juridica' => ['name' => 'Biblioteca jurídica', 'prompt' => 'softly blurred law library with rows of leather-bound books'],
        'sala-reuniao' => ['name' => 'Sala de reunião', 'prompt' => 'softly blurred modern meeting room with a glass table'],
        'apartamento' => ['name' => 'Apartamento', 'prompt' => 'softly blurred bright, modern apartment living room'],
        'predio' => ['name' => 'Fachada de prédio', 'prompt' => 'softly blurred modern residential building facade'],
        'salao' => ['name' => 'Salão', 'prompt' => 'softly blurred modern beauty salon with mirrors and chairs'],
        'espelho' => ['name' => 'Espelho iluminado', 'prompt' => 'softly blurred makeup mirror framed by round bulbs'],
        'parede-clara' => ['name' => 'Parede clara', 'prompt' => 'clean light beige wall'],
        'palco' => ['name' => 'Palco', 'prompt' => 'softly blurred stage with warm spotlights'],
        'estante' => ['name' => 'Estante de livros', 'prompt' => 'softly blurred bookshelf full of books'],
        'escritorio-tech' => ['name' => 'Escritório de startup', 'prompt' => 'softly blurred modern startup office with plants and screens'],
        'cozinha' => ['name' => 'Cozinha profissional', 'prompt' => 'softly blurred professional stainless-steel kitchen'],
        'padaria' => ['name' => 'Padaria', 'prompt' => 'softly blurred bakery with shelves of bread'],
        'sala-aula' => ['name' => 'Sala de aula', 'prompt' => 'softly blurred classroom with a whiteboard'],
        'academia' => ['name' => 'Academia', 'prompt' => 'softly blurred modern gym'],
        'lavoura' => ['name' => 'Lavoura', 'prompt' => 'softly blurred crop field at golden hour'],
        'fazenda' => ['name' => 'Fazenda', 'prompt' => 'softly blurred farm with green pastures and a barn'],
        'curral' => ['name' => 'Curral', 'prompt' => 'softly blurred rustic wooden corral'],
    ],

    'outfits' => [
        'blazer' => ['name' => 'Blazer', 'prompt' => 'navy blazer over a white shirt'],
        'terno' => ['name' => 'Terno', 'prompt' => 'dark charcoal suit with a white shirt'],
        'camisa' => ['name' => 'Camisa social', 'prompt' => 'light blue button-up dress shirt'],
        'blusa' => ['name' => 'Blusa social', 'prompt' => 'elegant blouse in a neutral tone'],
        'sueter' => ['name' => 'Suéter', 'prompt' => 'fine-knit crew-neck sweater'],
        'gola-alta' => ['name' => 'Gola alta', 'prompt' => 'black turtleneck'],
        'camiseta' => ['name' => 'Camiseta', 'prompt' => 'plain dark crew-neck t-shirt'],
        'linho' => ['name' => 'Camisa de linho', 'prompt' => 'light linen shirt'],
        'jaqueta-jeans' => ['name' => 'Jaqueta jeans', 'prompt' => 'denim jacket over a white t-shirt'],
        'beca-vermelha' => ['name' => 'Beca, faixa vermelha', 'prompt' => 'black graduation gown with a red sash'],
        'beca-azul' => ['name' => 'Beca, faixa azul', 'prompt' => 'black graduation gown with a royal blue sash'],
        'beca-verde' => ['name' => 'Beca, faixa verde', 'prompt' => 'black graduation gown with a green sash'],
        'beca-amarela' => ['name' => 'Beca, faixa amarela', 'prompt' => 'black graduation gown with a golden yellow sash'],
        'beca-roxa' => ['name' => 'Beca, faixa roxa', 'prompt' => 'black graduation gown with a purple sash'],
        'beca-branca' => ['name' => 'Beca, faixa branca', 'prompt' => 'black graduation gown with a white sash'],
        'jaleco' => ['name' => 'Jaleco', 'prompt' => 'white lab coat over a light shirt'],
        'pijama-cirurgico' => ['name' => 'Pijama cirúrgico', 'prompt' => 'teal medical scrubs'],
        'polo' => ['name' => 'Camisa polo', 'prompt' => 'navy polo shirt'],
        'avental-salao' => ['name' => 'Avental de salão', 'prompt' => 'black salon apron over a black top'],
        'jaleco-estetica' => ['name' => 'Jaleco de estética', 'prompt' => 'short white beauty clinic tunic'],
        'moletom' => ['name' => 'Moletom', 'prompt' => 'plain gray hoodie'],
        'dolma' => ['name' => 'Dólmã', 'prompt' => 'white double-breasted chef jacket'],
        'avental-cozinha' => ['name' => 'Avental de cozinha', 'prompt' => 'dark denim kitchen apron over a white t-shirt'],
        'esportiva' => ['name' => 'Roupa esportiva', 'prompt' => 'fitted athletic performance t-shirt'],
        'agasalho' => ['name' => 'Jaqueta esportiva', 'prompt' => 'sporty zip-up track jacket'],
        'xadrez' => ['name' => 'Camisa xadrez', 'prompt' => 'plaid flannel button-up shirt'],
        'chapeu' => ['name' => 'Camisa e chapéu', 'prompt' => 'light denim shirt and a wide-brim country hat'],
        'colete' => ['name' => 'Colete de campo', 'prompt' => 'utility field vest over a button-up shirt'],
    ],

    'expressions' => [
        'sorriso-leve' => ['name' => 'Sorriso leve', 'prompt' => 'slight confident smile'],
        'sorriso' => ['name' => 'Sorriso aberto', 'prompt' => 'warm open smile'],
        'serio' => ['name' => 'Sério', 'prompt' => 'serious, confident expression with the mouth closed'],
        'neutro' => ['name' => 'Neutro', 'prompt' => 'neutral expression with the mouth closed'],
    ],

];
