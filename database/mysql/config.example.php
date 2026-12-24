<?php
// Copy this file to royalarm-db-config.php ONE level above public_html (safest),
// or config.php inside the same folder protected from direct web access.
// NEVER commit config.php, royalarm-db-config.php, or real passwords to Git!

return [
    'host' => '127.0.0.1',
    'port' => 3306,
    'database' => 'YOUR_DB_NAME',
    'user' => 'YOUR_DB_USER',
    'password' => 'YOUR_STRONG_DB_PASSWORD',
    // Generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
    // Must match MAIN_DB_API_TOKEN in Cloudflare Dashboard -> Variables and Secrets.
    'api_token' => 'REPLACE_WITH_64_CHAR_RANDOM_TOKEN',
];
