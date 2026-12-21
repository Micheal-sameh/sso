<?php

namespace App\Enums;

/**
 * The user fields an app can be sent (claims of UserDTO::toOidcArray(), plus
 * `services`). `sub` is not listed: every app always gets it.
 *
 * Each OAuth client chooses which of these it receives (ClientMeta::sharedClaims()).
 * A third-party app is further limited to the claims its token's scopes cover,
 * so a choice here can only send it less.
 */
enum UserClaim: string
{
    case Name = 'name';
    case Picture = 'picture';
    case Email = 'email';
    case PhoneNumber = 'phone_number';
    case Birthdate = 'birthdate';
    case MembershipCode = 'membership_code';
    case Stage = 'stage';
    case Groups = 'groups';
    case Services = 'services';

    /**
     * What an app is always sent and an admin cannot switch off: every app gets
     * the name, and an internal app also the phone number and membership code.
     *
     * @return list<string>
     */
    public static function required(bool $internal): array
    {
        return $internal
            ? [self::Name->value, self::PhoneNumber->value, self::MembershipCode->value]
            : [self::Name->value];
    }

    /**
     * What an app receives until an admin chooses otherwise: just what it must always get.
     *
     * @return list<string>
     */
    public static function defaults(bool $internal): array
    {
        return self::required($internal);
    }

    /**
     * A chosen list with the fields the app must always get added in front.
     *
     * @param  list<string>  $chosen
     * @return list<string>
     */
    public static function withRequired(array $chosen, bool $internal): array
    {
        return array_values(array_unique([...self::required($internal), ...$chosen]));
    }

    /**
     * Every claim with whether an internal and an external app must always get
     * it, for the client form.
     *
     * @return list<array{value: string, required_internal: bool, required_external: bool}>
     */
    public static function options(): array
    {
        return array_map(fn (self $claim) => [
            'value' => $claim->value,
            'required_internal' => in_array($claim->value, self::required(true), true),
            'required_external' => in_array($claim->value, self::required(false), true),
        ], self::cases());
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_map(fn (self $claim) => $claim->value, self::cases());
    }
}
