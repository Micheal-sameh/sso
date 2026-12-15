# Deploying the auth/accounts host split on Arch Linux

`auth.avarewase.com` serves OAuth sign-in only; `accounts.avarewase.com` serves the
management dashboard. Both hostnames hit the same container. The split itself lives in
`app/Http/Middleware/RestrictByHost.php`; this page is the server side.

## 1. DNS / Cloudflare

Add an `accounts` record next to `auth` pointing at the same server (proxied is fine).
If Cloudflare is on, set SSL mode to **Full (strict)**.

## 2. Packages

```bash
sudo pacman -S --needed nginx certbot certbot-nginx docker docker-compose git
sudo systemctl enable --now docker nginx
```

## 3. Certificate covering both names

```bash
sudo certbot certonly --nginx -d auth.avarewase.com -d accounts.avarewase.com
sudo systemctl enable --now certbot-renew.timer
```

(Behind Cloudflare's proxy, use `--dns-cloudflare`, or install a Cloudflare Origin
certificate and point the two `ssl_certificate*` lines at it.)

## 4. nginx

Arch's stock `nginx.conf` has no `conf.d` include. Make sure the `http { }` block ends with:

```nginx
include /etc/nginx/conf.d/*.conf;
```

Then:

```bash
sudo cp deploy/nginx/avarewase.conf /etc/nginx/conf.d/avarewase.conf
sudoedit /etc/nginx/conf.d/avarewase.conf        # set `root` to <checkout>/public
sudo nginx -t && sudo systemctl reload nginx
```

## 5. App

Add to the server's `.env` (the example file already has them):

```
APP_URL=https://auth.avarewase.com
AUTH_HOST=auth.avarewase.com
ACCOUNTS_HOST=accounts.avarewase.com
```

```bash
git pull
docker compose up -d --build
docker compose exec app php artisan config:clear   # only if config was cached
```

`SESSION_DOMAIN` must stay `null` so each host keeps its own session cookie.

## 6. Check

```bash
curl -si https://auth.avarewase.com/          | head -1   # 404
curl -si https://auth.avarewase.com/login     | head -1   # 404 (no OAuth redirect)
curl -si https://auth.avarewase.com/admin/users | head -1 # 404
curl -si https://accounts.avarewase.com/login | head -1   # 200
curl -si https://accounts.avarewase.com/oauth/authorize | head -1  # 404
```

Then start a real sign-in from a client app: it should land on the `auth.` login page,
and after login return to the app. Admins sign in to the dashboard on `accounts.`.

Client apps keep using `https://auth.avarewase.com` for `/oauth/authorize`, `/oauth/token`
and `/api/userinfo`; nothing changes for them.
