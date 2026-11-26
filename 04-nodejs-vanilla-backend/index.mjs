import http from "node:http";

const PORT = process.env.PORT ?? 3111;

const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (req.method === "GET" && url.pathname === "/echo") {
        const value = url.searchParams.get("value") ?? "";

        res.writeHead(200, {"Content-Type": "text/plain; charset=utf-8"});
        res.end(value);
        return;
    }

    if (req.method === "GET" && url.pathname === "/technologies") {
        const technologies = [
            {id: 1, name: "HTML", category: "frontend"},
            {id: 2, name: "CSS", category: "frontend"},
            {id: 3, name: "JavaScript", category: "frontend"},
            {id: 4, name: "TypeScript", category: "frontend"},
            {id: 5, name: "React", category: "frontend"},
            {id: 6, name: "Node.js", category: "backend"},
            {id: 7, name: "PostgreSQL", category: "backend"},
            {id: 8, name: "Docker", category: "devops"},
            {id: 9, name: "Git", category: "tools"},
        ];

        res.writeHead(200, {"Content-Type": "application/json; charset=utf-8"});
        res.end(JSON.stringify(technologies));
        return;
    }

    if (req.method === "GET" && url.pathname === "/schedule") {
        const schedule = [
            {id: 1, date: "2026-11-01", topic: "HTML & CSS basics"},
            {id: 2, date: "2026-11-05", topic: "JavaScript fundamentals"},
            {id: 3, date: "2026-11-09", topic: "TypeScript"},
            {id: 4, date: "2026-11-12", topic: "React components"},
            {id: 5, date: "2026-11-16", topic: "Node.js http module"},
            {id: 6, date: "2026-11-19", topic: "PostgreSQL queries"},
            {id: 7, date: "2026-11-23", topic: "Docker containers"},
            {id: 8, date: "2026-11-26", topic: "Git workflow"},
        ];

        const from = url.searchParams.get("from");
        const to = url.searchParams.get("to");
        const datePattern = /^\d{4}-\d{2}-\d{2}$/;

        if ((from && !datePattern.test(from)) || (to && !datePattern.test(to))) {
            res.writeHead(400, {"Content-Type": "application/json; charset=utf-8"});
            res.end(JSON.stringify({error: "from and to must be in YYYY-MM-DD format"}));
            return;
        }

        const filtered = schedule.filter((item) => (!from || item.date >= from) && (!to || item.date <= to));

        res.writeHead(200, {"Content-Type": "application/json; charset=utf-8"});
        res.end(JSON.stringify(filtered));
        return;
    }

    res.writeHead(404, {"Content-Type": "text/plain; charset=utf-8"});
    res.end("Not Found");
});

server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
