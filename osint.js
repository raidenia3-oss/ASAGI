;(function () {
// ASAGI - OSINT: investigacion de fuentes abiertas desde el celular.
// Solo targets externos, sin loopback.
window.asagiOsint = {
  email: function(email) {
    var parts = email.split("@");
    if (parts.length !== 2) return { error: "email invalido" };
    return { email: email, user: parts[0], domain: parts[1], nota: "usar API externa para MX/Gravatar" };
  },
  ip: function(ip) {
    if (ip === "127.0.0.1" || ip === "localhost") return { error: "loopback no permitido" };
    return fetch("http://ip-api.com/json/" + ip + "?fields=status,country,regionName,city,isp")
      .then(function(r) { return r.json(); })
      .catch(function(e) { return { error: String(e) }; });
  },
  username: function(username) {
    var platforms = ["github", "twitter", "instagram", "reddit"];
    return { username: username, platforms: platforms, nota: "verificar manualmente" };
  },
};
})();

