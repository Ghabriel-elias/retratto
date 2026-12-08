<?php

namespace App\Support;

use Illuminate\Validation\ValidationException;

/**
 * The photo styles a customer can order: an occasion (LinkedIn, 3x4...) combined with one of its backgrounds,
 * outfits and expressions, all defined in config/estudio.php. A combination is stored on the photo as a key
 * like "linkedin:escritorio:terno:sorriso-leve".
 */
class Styles
{
    private const PARTS = ['background' => 'backgrounds', 'outfit' => 'outfits', 'expression' => 'expressions'];

    /** The catalogue as the studio page needs it. */
    public static function catalog(): array
    {
        $names = fn (string $group) => collect(config("estudio.$group"))->map(fn (array $o) => ['name' => $o['name']])->all();

        return [
            'max_per_order' => config('estudio.max_per_order'),
            'occasions' => collect(config('estudio.occasions'))->map(fn (array $o, string $id) => [
                'id' => $id,
                'name' => $o['name'],
                'description' => $o['description'],
                'backgrounds' => $o['backgrounds'],
                'outfits' => $o['outfits'],
                'expressions' => $o['expressions'],
            ])->values()->all(),
            'backgrounds' => $names('backgrounds'),
            'outfits' => $names('outfits'),
            'expressions' => $names('expressions'),
        ];
    }

    /** How many different photos the catalogue can describe. */
    public static function combinations(): int
    {
        return collect(config('estudio.occasions'))
            ->sum(fn (array $o) => count($o['backgrounds']) * count($o['outfits']) * count($o['expressions']));
    }

    /**
     * Turns one ordered item into its stored key, label and prompt. Missing options fall back to the occasion's
     * defaults; an option the occasion does not offer is a validation error on "styles.$index".
     *
     * @param  array{occasion: string, background?: ?string, outfit?: ?string, expression?: ?string}  $item
     * @return array{key: string, label: string, prompt: string}
     */
    public static function resolve(array $item, int $index): array
    {
        $occasion = config("estudio.occasions.{$item['occasion']}");
        $chosen = [];
        foreach (self::PARTS as $field => $group) {
            $id = ($item[$field] ?? null) ?: $occasion[$group][0];
            if (! in_array($id, $occasion[$group], true)) {
                throw ValidationException::withMessages(["styles.$index" => 'Essa combinação de estilo não existe.']);
            }
            $chosen[$field] = $id;
        }

        $part = fn (string $field) => config('estudio.'.self::PARTS[$field].'.'.$chosen[$field]);
        $prompt = $occasion['prompt']
            .' Background: '.$part('background')['prompt'].'.'
            .' Outfit: '.$part('outfit')['prompt'].'.'
            .' Expression: '.$part('expression')['prompt'].'.';

        return [
            'key' => implode(':', [$item['occasion'], ...array_values($chosen)]),
            'label' => self::label($item['occasion'], $chosen),
            'prompt' => $prompt,
        ];
    }

    /** Human label of a stored key; also understands the plain occasion ids of photos made before combinations. */
    public static function labelFor(string $key): string
    {
        [$occasion, $background, $outfit, $expression] = array_pad(explode(':', $key), 4, null);
        if (! config("estudio.occasions.$occasion")) {
            return $key;
        }

        return self::label($occasion, array_filter(compact('background', 'outfit')));
    }

    /** "LinkedIn · Escritório · Terno" (the expression is left out to keep it short). */
    private static function label(string $occasion, array $chosen): string
    {
        $parts = [config("estudio.occasions.$occasion.name")];
        foreach (['background', 'outfit'] as $field) {
            if (! empty($chosen[$field])) {
                $parts[] = config('estudio.'.self::PARTS[$field].'.'.$chosen[$field].'.name') ?? $chosen[$field];
            }
        }

        return implode(' · ', $parts);
    }
}
