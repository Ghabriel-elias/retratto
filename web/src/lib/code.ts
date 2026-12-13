// E-mail codes (confirming the address and resetting the password) have six digits; "send again" waits a minute.
export const CODE_DIGITS = 6
export const RESEND_SECONDS = 60
export const emptyCode = () => Array<string>(CODE_DIGITS).fill('')
