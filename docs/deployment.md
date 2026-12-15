# Deployment Guide

## Infrastructure

Ubuntu Linux VPS, Docker Compose, PostgreSQL 17,
Gunicorn, Nginx and Let's Encrypt HTTPS.

## 1. Server Preparation

Use a non-root deployment account with sudo access
and SSH key authentication.

```bash
sudo apt update
sudo apt install -y git docker.io docker-compose-v2 nginx certbot python3-certbot-nginx
sudo systemctl enable --now docker nginx
```

Configure the firewall to allow SSH, HTTP and HTTPS.
Verify SSH key access before disabling password and root login.

## 2. Application Setup

```bash
git clone https://github.com/Ikrammoha/OmniSupport.git
cd OmniSupport
cp .env.example .env
chmod 600 .env
```

Configure strong secrets, database credentials and the production
hostname in `.env`.

Production security settings:

```env
DEBUG=False
ALLOWED_HOSTS=localhost,127.0.0.1,srv2278255.hstgr.cloud
CSRF_TRUSTED_ORIGINS=https://srv2278255.hstgr.cloud
SECURE_SSL_REDIRECT=True
SESSION_COOKIE_SECURE=True
CSRF_COOKIE_SECURE=True
SECURE_HSTS_SECONDS=86400
```

Never commit actual credentials.

## 3. Nginx and HTTPS

Configure host Nginx with the production hostname.
The application location forwards requests to the frontend:

```nginx
location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

Set `client_max_body_size 6M` in the server block.

Obtain an HTTPS certificate:

```bash
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d srv2278255.hstgr.cloud --redirect
```

In the HTTPS server block, configure a single HSTS header:

```nginx
proxy_hide_header Strict-Transport-Security;
add_header Strict-Transport-Security "max-age=86400" always;
```

## 4. Start Services

```bash
sudo docker compose config --quiet
sudo docker compose up -d --build
sudo docker compose ps
sudo docker compose exec backend python manage.py seed_demo
```

## 5. Verification and Maintenance

```bash
curl https://srv2278255.hstgr.cloud/api/v1/health/
sudo docker compose logs --tail=20 scheduler
sudo certbot renew --dry-run
```

Deploy subsequent updates:

```bash
git pull origin main
sudo docker compose up -d --build
```

Run backend tests using a dedicated development database:

```bash
cd backend
python manage.py test
```

Persistent database and media volumes must be backed up.
Never use `docker compose down -v` on production unless
intentional data removal is required.
