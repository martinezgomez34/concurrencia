/// <reference types="bun-types" />

const books: { id: number; title: string; author: string }[] = [
  { id: 1, title: "El Principito", author: "Antoine de Saint-Exupéry" },
  { id: 2, title: "Cien Años de Soledad", author: "Gabriel García Márquez" },
  { id: 3, title: "1984", author: "George Orwell" },
];

const server = Bun.serve({
  port: 3000,
  fetch(req: Request, server: Bun.Server): Response {
    const url = new URL(req.url);

    // GET /books -> devuelve todos los libros
    if (req.method === "GET" && url.pathname === "/books") {
      return new Response(JSON.stringify(books), {
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response("Not Found", { status: 404 });
  },
});

console.log(`🚀 Servidor corriendo en http://localhost:${server.port}`);
