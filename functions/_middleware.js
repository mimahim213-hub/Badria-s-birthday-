
function page(passwordError = false) {
  return new Response(`<!DOCTYPE html>
<html lang="en">
<head>
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Birthday Surprise</title>
<style>
body{margin:0;background:#10121c;color:white;font-family:Arial;display:grid;place-items:center;min-height:100vh}
main{width:85%;max-width:360px;text-align:center}
input,button{box-sizing:border-box;width:100%;padding:15px;margin-top:14px;border-radius:9px;font-size:16px}
input{border:1px solid #aaa}
button{background:#e7b85c;color:#171717;border:0;font-weight:bold}
p{color:#ff9999}
</style>
</head>
<body>
<main>
<h2>A Surprise Awaits You</h2>
<p>Enter the secret password to continue.</p>
<form method="POST">
<input type="password" name="password" placeholder="Enter password" required autofocus>
<button type="submit">Unlock</button>
</form>
${passwordError ? "<p>Incorrect password. Try again.</p>" : ""}
</main>
</body>
</html>`, {
    headers: {
      "Content-Type": "text/html; charset=UTF-8",
      "Cache-Control": "no-store"
    }
  });
}

async function sign(secret, expiry) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const result = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(expiry)
  );
  return btoa(String.fromCharCode(...new Uint8Array(result)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function onRequest({ request, env, next }) {
  const secret = env.SITE_PASSWORD;
  if (!secret) return new Response("Password protection is not configured.", { status: 500 });

  const cookies = request.headers.get("Cookie") || "";
  const match = cookies.match(/(?:^|;\s*)badria_access=([^;]+)/);

  if (match) {
    const parts = match[1].split(".");
    if (parts.length === 2) {
      const expiry = parts[0];
      const now = Math.floor(Date.now() / 1000);
      if (/^\d+$/.test(expiry) && Number(expiry) > now) {
        const expected = await sign(secret, expiry);
        if (parts[1] === expected) return next();
      }
    }
  }

  if (request.method === "POST") {
    const data = await request.formData();
    if (data.get("password") === secret) {
      const expiry = String(Math.floor(Date.now() / 1000) + 86400);
      const token = expiry + "." + await sign(secret, expiry);
      return new Response(null, {
        status: 303,
        headers: {
          "Location": new URL(request.url).pathname,
          "Set-Cookie": `badria_access=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=86400`
        }
      });
    }
    return page(true);
  }

  return page();
}
// Password protection deployment update
