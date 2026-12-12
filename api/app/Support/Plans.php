<?php

namespace App\Support;

/** Credit packages for sale, priced in cents (BRL). */
class Plans
{
    /** @return array<string, mixed> */
    public static function catalog(): array
    {
        $packages = [];
        foreach (config('estudio.packages') as $id => $p) {
            $packages[] = ['id' => $id, 'name' => $p['name'], 'credits' => $p['credits'], 'price' => $p['price']];
        }

        return ['packages' => $packages];
    }

    /**
     * What a purchase buys, or null if the package is not on sale.
     *
     * @return array{package: string, credits: int, amount: int, description: string}|null
     */
    public static function resolve(string $package): ?array
    {
        $p = config("estudio.packages.$package");

        return $p ? ['package' => $package, 'credits' => $p['credits'], 'amount' => $p['price'], 'description' => "Retratto: {$p['name']}"] : null;
    }
}
