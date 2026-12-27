window.API_URL = "http://localhost:8080/api/entries";
window.authFetch = async (url, opt = {}) => {
  let auth = sessionStorage.getItem("auth");
  if (!auth) auth = "Basic " + btoa(prompt("Username") + ":" + prompt("Password"));
  const r = await fetch(url, { ...opt, headers: { ...opt.headers, Authorization: auth } });
  r.status === 401 ? sessionStorage.removeItem("auth") : sessionStorage.setItem("auth", auth);
  return r;
};
