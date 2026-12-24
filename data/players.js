// Играчите в приложението.
//   user     – потребителско име за вход: малки латински букви, цифри, точка или тире
//   name     – име, което се показва
//   position – пост: middle, libero, outside, opposite или setter (виж data/programs.js)
//
// ПИН кодът не се пише тук. За всеки играч се прави акаунт във Firebase
// (Authentication → Users → Add user) с имейл <user>@programa.app и парола = ПИН (поне 6 цифри).
// Помощна страница: tools/player.html.

window.PLAYERS = [
  { user: 'borislav', name: 'Bobi', position: 'middle' },
  { user: 'halka', name: 'Халка', position: 'libero' },
];
