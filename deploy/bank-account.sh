# Makes the shop take payments on a real bank account that SePay watches.
# `sh deploy/bank-account.sh off` goes back to the simulated bank.
set -eu
# Elsewhere, A-Z may include small letters.
export LC_ALL=C
cd "$(dirname "$0")/.."

compose() { docker compose --file compose.server.yaml "$@"; }

without_account() {
  grep -vE '^BANK_(NAME|BIN|ACCOUNT_NUMBER|ACCOUNT_NAME)=' .env
}

# Asks until the answer matches, so that a typo cannot stop the shop.
ask() {
  while true; do
    printf '%s: ' "$1" >&2
    read -r answer
    if printf '%s\n' "$answer" | grep -qE "$2"; then break; fi
    echo "  $3" >&2
  done
}

if [ "${1:-}" = off ]; then
  settings=
else
  cat <<'BANKS'
The banks that SePay connects for personal accounts:
   1  ACB            5  MSB            9  VietinBank
   2  BIDV           6  OCB           10  VPBank
   3  KienlongBank   7  Sacombank
   4  MB Bank        8  TPBank
BANKS
  ask 'Your bank (1 to 10)' '^([1-9]|10)$' 'A number from 1 to 10.'
  case $answer in
    1) name='ACB' bin=970416 ;;
    2) name='BIDV' bin=970418 ;;
    3) name='KienlongBank' bin=970452 ;;
    4) name='MB Bank' bin=970422 ;;
    5) name='MSB' bin=970426 ;;
    6) name='OCB' bin=970448 ;;
    7) name='Sacombank' bin=970403 ;;
    8) name='TPBank' bin=970423 ;;
    9) name='VietinBank' bin=970415 ;;
    10) name='VPBank' bin=970432 ;;
  esac
  case $name in
    BIDV | KienlongBank | MSB | OCB)
      echo "SePay sees only money sent to a virtual account (VA) at $name."
      echo 'Create one at SePay and enter its number here.'
      ;;
  esac
  ask 'Account number' '^[0-9A-Z]{4,19}$' \
    '4 to 19 digits or capital letters, without spaces.'
  number=$answer
  ask 'Account holder, like NGUYEN VAN A' '^[A-Z]+( [A-Z]+)*$' \
    'Capital letters without accents.'
  settings="BANK_NAME=$name
BANK_BIN=$bin
BANK_ACCOUNT_NUMBER=$number
BANK_ACCOUNT_NAME=$answer"
fi

# Only its owner may read the secrets, also while they are being copied.
umask 077
{ without_account; printf '%s\n' "$settings"; } | sed '/^$/d' > .env.new
mv .env.new .env
compose up --detach --wait

if [ -z "$settings" ]; then
  echo 'The shop uses the simulated bank again.'
else
  echo
  echo "The shop now takes payments at $name, account $number."
  echo 'Secret key for the webhook at SePay (HMAC-SHA256). Show it to nobody:'
  sed -n 's/^BANK_WEBHOOK_SECRET=//p' .env
fi
