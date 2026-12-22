// Найпростіший сервер на вбудованому модулі http (без зовнішніх залежностей):
// роздає статичні файли застосунку (index.html, CSS, JS) і JSON-дані бажань через власний ендпоінт.
// Запуск: node server.js (чи npm start) у теці server, далі відкрити http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
// корінь застосунку - тека на рівень вище за server/, звідки роздаємо HTML/CSS/JS
const ROOT = path.join(__dirname, '..');
// локальні дані: 8 бажаних товарів у тій самій формі, що й у практикумах 6, 9, 11
const wishes = require('./wishes.json');

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
};

// відповідь JSON з правильним Content-Type і статус-кодом
function sendJson(res, status, data) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(data));
}

// роздача статичних файлів застосунку; файли поза коренем, тека server і приховані файли (.git) не віддаються
function serveStatic(res, pathname) {
    let relativePath;
    try {
        relativePath = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).slice(1);
    } catch (error) {
        sendJson(res, 400, { error: 'Некоректна адреса' });
        return;
    }
    const filePath = path.join(ROOT, relativePath);
    const isOutsideRoot = !filePath.startsWith(ROOT + path.sep);
    const isServerFile = filePath.toLowerCase().startsWith((path.join(ROOT, 'server') + path.sep).toLowerCase());
    const isHidden = relativePath.split(/[\\/]/).some(part => part.startsWith('.'));
    if (isOutsideRoot || isServerFile || isHidden) {
        sendJson(res, 404, { error: 'Не знайдено' });
        return;
    }
    fs.readFile(filePath, (error, content) => {
        if (error) {
            sendJson(res, 404, { error: 'Не знайдено' });
            return;
        }
        const type = MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': type });
        res.end(content);
    });
}

const server = http.createServer((req, res) => {
    // шлях без query-параметрів
    const pathname = req.url.split('?')[0];

    // GET /api/wishes - весь локальний список бажаних товарів
    if (req.method === 'GET' && pathname === '/api/wishes') {
        sendJson(res, 200, wishes);
        return;
    }

    // GET /api/wishes/:id - один товар за id чи 404 з JSON-повідомленням
    const match = pathname.match(/^\/api\/wishes\/([^/]+)$/);
    if (req.method === 'GET' && match) {
        const wish = wishes.find(item => String(item.id) === match[1]);
        if (!wish) {
            sendJson(res, 404, { error: 'Бажання не знайдено' });
            return;
        }
        sendJson(res, 200, wish);
        return;
    }

    // будь-який інший шлях /api/... - 404, а не порожня відповідь з кодом 200
    if (pathname.startsWith('/api/')) {
        sendJson(res, 404, { error: 'Не знайдено' });
        return;
    }

    if (req.method === 'GET') {
        serveStatic(res, pathname);
        return;
    }

    sendJson(res, 405, { error: 'Метод не підтримується' });
});

server.listen(PORT, () => console.log(`Сервер запущено на http://localhost:${PORT}`));
