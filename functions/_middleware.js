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


function enhanceBirthdayPage(response) {
  const contentType = response.headers.get("Content-Type") || "";
  if (!contentType.includes("text/html")) return response;

  const intro = `
    <div class="intro-starfield" aria-hidden="true">
      <span style="--x:7%;--delay:0s;--duration:5.8s">✦</span>
      <span style="--x:18%;--delay:1.1s;--duration:6.5s">✧</span>
      <span style="--x:31%;--delay:2.2s;--duration:5.2s">✦</span>
      <span style="--x:44%;--delay:.5s;--duration:6.8s">✧</span>
      <span style="--x:57%;--delay:2.8s;--duration:5.7s">✦</span>
      <span style="--x:69%;--delay:1.7s;--duration:6.2s">✧</span>
      <span style="--x:82%;--delay:.9s;--duration:5.4s">✦</span>
      <span style="--x:94%;--delay:3.1s;--duration:6.6s">✧</span>
    </div>
    <div class="card intro-card">
      <div class="intro-gift" aria-hidden="true">🎁</div>
      <p class="intro-kicker">A LITTLE MOMENT, JUST FOR YOU</p>
      <h1 class="script intro-title">A Surprise Awaits You</h1>
      <p class="intro-copy">Something special has been created just for you...</p>
      <div class="intro-divider"><span>✦</span><i></i><span>✦</span></div>
      <button class="intro-button" onclick="getAudio();startBirthdayMusic();document.getElementById('premiumMusicDock').style.display='flex';goTo('lightScreen')">Let's Begin <span>✧</span></button>
      <p class="intro-caption">A little moment before the magic begins.</p>
      <input id="pinInput" type="password" style="display:none" aria-hidden="true">
      <p id="pinError" style="display:none" aria-hidden="true"></p>
    </div>`;

  const styles = `
    .intro-screen{position:relative;isolation:isolate;overflow:hidden;background:radial-gradient(ellipse at 50% 35%,rgba(115,73,145,.28),transparent 58%),#100d20}
    .intro-starfield{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0}
    .intro-starfield span{position:absolute;left:var(--x);top:-12%;color:#ffe9a9;font-size:clamp(13px,3.5vw,21px);opacity:0;text-shadow:0 0 7px rgba(255,225,151,.95),0 0 17px rgba(255,190,112,.65);animation:introStarFall var(--duration) linear var(--delay) infinite}
    @keyframes introStarFall{0%{transform:translate3d(0,-10vh,0) rotate(0deg) scale(.55);opacity:0}12%{opacity:.95}72%{opacity:.8}100%{transform:translate3d(22px,115vh,0) rotate(240deg) scale(1.05);opacity:0}}
    .intro-card{position:relative;z-index:1;width:min(88%,390px);margin:auto;padding:30px 22px 25px;border:1px solid rgba(255,220,165,.42);border-radius:28px;background:linear-gradient(155deg,rgba(42,31,64,.94),rgba(20,17,39,.96));box-shadow:0 0 32px rgba(218,164,255,.15),0 18px 55px rgba(0,0,0,.38);animation:introCardAppear 1s cubic-bezier(.2,.75,.25,1) both;text-align:center}
    @keyframes introCardAppear{from{opacity:0;transform:translateY(18px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}
    .intro-gift{font-size:49px;margin-bottom:8px;filter:drop-shadow(0 0 12px rgba(255,205,127,.45))}
    .intro-kicker{font-size:10px;letter-spacing:2.3px;color:#f4d79c;margin:5px 0 13px}
    .intro-title{font-size:clamp(30px,8vw,42px);line-height:1.18;color:#ffe6b5;text-shadow:0 0 16px rgba(255,202,131,.24);margin:0 0 14px}
    .intro-copy{font-size:14px;line-height:1.7;color:#eee4f5;margin:0 auto;max-width:270px}
    .intro-divider{display:flex;align-items:center;justify-content:center;gap:12px;color:#f8d58c;margin:20px auto 17px}
    .intro-divider i{display:block;width:74px;height:1px;background:linear-gradient(90deg,transparent,#e9c17e,transparent)}
    .intro-button{min-width:190px;padding:14px 24px;border:1px solid rgba(255,239,198,.7);border-radius:30px;background:linear-gradient(135deg,#f5d38e,#d99c59);color:#281a27;font-weight:700;box-shadow:0 0 20px rgba(255,194,112,.28);letter-spacing:.3px}
    .intro-button span{margin-left:7px;font-size:18px}
    .intro-caption{font-size:11px;color:#c8b9d5;margin:15px 0 0;letter-spacing:.25px}
    .cake-flame{top:1.9%}
  `;

  return new HTMLRewriter()
    .on("section#pinScreen", {
      element(element) {
        element.setAttribute("id", "welcomeIntroScreen");
        element.setAttribute("class", "screen active intro-screen");
        element.setInnerContent(intro, { html: true });
      }
    })
    .on("head", {
      element(element) {
        element.append("<style>" + styles + "</style>", { html: true });
      }
    })
    .transform(response);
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
        if (parts[1] === expected) return enhanceBirthdayPage(await next());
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
