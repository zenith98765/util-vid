const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
// ⚠️ CHANGE THIS to your exact folder path containing your videos
const VIDEO_FOLDER_PATH = 'D:/centi/booa'; 

// Byte parsing function to calculate total running length from TS headers
function getTSDuration(filePath) {
    try {
        const BUFFER_SIZE = 188 * 1000;
        const stat = fs.statSync(filePath);
        const fileSize = stat.size;
        if (fileSize < BUFFER_SIZE) return 0;

        const fd = fs.openSync(filePath, 'r');
        const firstBuffer = Buffer.alloc(BUFFER_SIZE);
        const lastBuffer = Buffer.alloc(BUFFER_SIZE);

        fs.readSync(fd, firstBuffer, 0, BUFFER_SIZE, 0);
        fs.readSync(fd, lastBuffer, 0, BUFFER_SIZE, fileSize - BUFFER_SIZE);
        fs.closeSync(fd);

        let firstPCR = null;
        let lastPCR = null;

        for (let i = 0; i < BUFFER_SIZE - 188; i += 188) {
            if (firstBuffer[i] === 0x47) {
                const hasAdaptation = (firstBuffer[i + 3] & 0x20) >> 5;
                if (hasAdaptation && firstBuffer[i + 4] > 4 && (firstBuffer[i + 5] & 0x10)) {
                    firstPCR = ((firstBuffer[i + 6] << 24) | (firstBuffer[i + 7] << 16) | (firstBuffer[i + 8] << 8) | firstBuffer[i + 9]) >>> 0;
                    break;
                }
            }
        }

        for (let i = BUFFER_SIZE - 188; i >= 0; i -= 188) {
            if (lastBuffer[i] === 0x47) {
                const hasAdaptation = (lastBuffer[i + 3] & 0x20) >> 5;
                if (hasAdaptation && lastBuffer[i + 4] > 4 && (lastBuffer[i + 5] & 0x10)) {
                    lastPCR = ((lastBuffer[i + 6] << 24) | (lastBuffer[i + 7] << 16) | (lastBuffer[i + 8] << 8) | lastBuffer[i + 9]) >>> 0;
                    break;
                }
            }
        }

        if (firstPCR !== null && lastPCR !== null) {
            const duration = (lastPCR - firstPCR) / 90000;
            if (duration > 0) return duration;
        }
    } catch (e) {
        console.error("Failed parsing metadata duration timestamps.");
    }
    return 0;
}

const server = http.createServer((req, res) => {
    // Serves the HTML frontend file locally
    if (req.url === '/' || req.url === '/index.html') {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(fs.readFileSync(path.join(__dirname, 'index.html')));
        return;
    }

    // Serves the local library asset dependency
    if (req.url === '/mpegts.min.js') {
        const libPath = path.join(__dirname, 'mpegts.min.js');
        if (fs.existsSync(libPath)) {
            res.writeHead(200, { 'Content-Type': 'application/javascript' });
            res.end(fs.readFileSync(libPath));
        } else {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('Missing library');
        }
        return;
    }

    // API Directory scanning layer
    if (req.url === '/api/videos') {
        if (!fs.existsSync(VIDEO_FOLDER_PATH)) {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify([]));
            return;
        }

        fs.readdir(VIDEO_FOLDER_PATH, (err, files) => {
            if (err) {
                res.writeHead(500, { 'Content-Type': 'text/plain' });
                res.end('Error');
                return;
            }
            const videoFiles = files.filter(file => {
                const ext = path.extname(file).toLowerCase();
                return ext === '.mp4' || ext === '.ts';
            }).map(file => {
                const fullPath = path.join(VIDEO_FOLDER_PATH, file);
                return { name: file, duration: file.toLowerCase().endsWith('.ts') ? getTSDuration(fullPath) : 0 };
            });
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(videoFiles));
        });
        return;
    }

    // High performance video binary streaming logic
    if (req.url.startsWith('/video-library/')) {
        const fileName = decodeURIComponent(req.url.replace('/video-library/', ''));
        const filePath = path.join(VIDEO_FOLDER_PATH, fileName);

        if (!fs.existsSync(filePath)) {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('Not Found');
            return;
        }

        const ext = path.extname(filePath).toLowerCase();
        let contentType = ext === '.ts' ? 'video/mp2t' : 'video/mp4';
        const stat = fs.statSync(filePath);
        const fileSize = stat.size;
        const range = req.headers.range;

        if (range) {
            const parts = range.replace(/bytes=/, "").split("-");
            const start = parseInt(parts, 10);
            const end = parts ? parseInt(parts, 10) : fileSize - 1;
            const chunksize = (end - start) + 1;
            
            const fileStream = fs.createReadStream(filePath, { start, end });
            res.writeHead(206, {
                'Content-Range': `bytes ${start}-${end}/${fileSize}`,
                'Accept-Ranges': 'bytes',
                'Content-Length': chunksize,
                'Content-Type': contentType
            });
            fileStream.pipe(res);
        } else {
            res.writeHead(200, { 'Content-Length': fileSize, 'Content-Type': contentType });
            fs.createReadStream(filePath).pipe(res);
        }
        return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
});

server.listen(PORT, () => {
    console.log(`🚀 Clean Two-File System active at http://localhost:${PORT}`);
});
