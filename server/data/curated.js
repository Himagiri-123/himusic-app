// Curated / verified data used by the Home screen. Edit freely - no code changes needed.
//
// ARTISTS: name -> { wiki, image, aliases }
//   image   : a direct image URL you have checked by eye. It always wins (use this to fix a wrong portrait).
//   wiki    : exact Wikipedia article title; its lead photo is used (only when the article title matches the name).
//   aliases : other spellings that a YouTube channel for this person may use (for strict name matching).
export const ARTISTS = {
  "Sid Sriram": { wiki: "Sid Sriram" },
  "Devi Sri Prasad": { wiki: "Devi Sri Prasad", aliases: ["DSP"] },
  "Thaman S": { wiki: "Thaman S", aliases: ["S Thaman", "Thaman"] },
  "S. P. Balasubrahmanyam": { wiki: "S. P. Balasubrahmanyam", aliases: ["SP Balasubrahmanyam", "SP Balu", "S P Balasubramaniam"] },
  "Anurag Kulkarni": { wiki: "Anurag Kulkarni (singer)" },
  "M. M. Keeravani": { wiki: "M. M. Keeravani", aliases: ["MM Keeravani", "M M Keeravaani", "Keeravani"] },
  "Shreya Ghoshal": { wiki: "Shreya Ghoshal" },
  "Chinmayi": { wiki: "Chinmayi", aliases: ["Chinmayi Sripaada"] },
  "Armaan Malik": { wiki: "Armaan Malik" },
  "Anirudh Ravichander": { wiki: "Anirudh Ravichander", aliases: ["Anirudh"] },
  "Arijit Singh": { wiki: "Arijit Singh" },
  "A. R. Rahman": { wiki: "A. R. Rahman", aliases: ["AR Rahman", "A R Rahman"] },
  // heroes
  "Ram Charan": { wiki: "Ram Charan" },
  "Allu Arjun": { wiki: "Allu Arjun" },
  "Mahesh Babu": { wiki: "Mahesh Babu" },
  "Jr NTR": { wiki: "N. T. Rama Rao Jr.", aliases: ["NTR", "Jr. NTR", "N T Rama Rao Jr"] },
  "Prabhas": { wiki: "Prabhas" },
  "Pawan Kalyan": { wiki: "Pawan Kalyan" },
  "Chiranjeevi": { wiki: "Chiranjeevi" },
  "Nani": { wiki: "Nani (actor)" },
  "Vijay Deverakonda": { wiki: "Vijay Deverakonda" },
  "Balakrishna": { wiki: "Nandamuri Balakrishna", aliases: ["Nandamuri Balakrishna", "NBK"] },
  "Venkatesh": { wiki: "Venkatesh Daggubati", aliases: ["Venkatesh Daggubati", "Victory Venkatesh"] },
  "Nagarjuna": { wiki: "Nagarjuna (actor)", aliases: ["Akkineni Nagarjuna"] },
};

// MOVIES: shown in "New Movie Albums" (newest first). `title` is what is matched inside song titles, so keep it
// exactly as it appears in the songs' names. `image` (optional) = verified poster URL; otherwise the poster comes from
// the movie's Wikipedia article (`wiki`), and if that is missing, from the movie's own first matching song.
// `also` = other names the movie is credited under in song titles.
export const MOVIES = [
  { title: "OG", year: 2025, wiki: "They Call Him OG", also: ["They Call Him OG"], hero: "Pawan Kalyan", music: "Thaman S" },
  { title: "Akhanda 2", year: 2025, wiki: "Akhanda 2", also: ["Akhanda 2 Thaandavam"], hero: "Balakrishna", music: "Thaman S" },
  { title: "Mirai", year: 2025, wiki: "Mirai (film)", hero: "Teja Sajja", music: "Gowra Hari" },
  { title: "Kuberaa", year: 2025, wiki: "Kuberaa", hero: "Dhanush", music: "Devi Sri Prasad" },
  { title: "HIT 3", year: 2025, wiki: "HIT: The Third Case", also: ["HIT The Third Case"], hero: "Nani", music: "Mickey J Meyer" },
  { title: "Thandel", year: 2025, wiki: "Thandel", hero: "Naga Chaitanya", music: "Devi Sri Prasad" },
  { title: "Game Changer", year: 2025, wiki: "Game Changer (film)", hero: "Ram Charan", music: "Thaman S" },
  { title: "Daaku Maharaaj", year: 2025, wiki: "Daaku Maharaaj", hero: "Balakrishna", music: "Thaman S" },
  { title: "Pushpa 2", year: 2024, wiki: "Pushpa 2: The Rule", also: ["Pushpa 2 The Rule"], hero: "Allu Arjun", music: "Devi Sri Prasad" },
  { title: "Lucky Baskhar", year: 2024, wiki: "Lucky Baskhar", hero: "Dulquer Salmaan", music: "G. V. Prakash Kumar" },
  { title: "Devara", year: 2024, wiki: "Devara: Part 1", also: ["Devara Part 1"], hero: "Jr NTR", music: "Anirudh Ravichander" },
  { title: "Kalki 2898 AD", year: 2024, wiki: "Kalki 2898 AD", hero: "Prabhas", music: "Santhosh Narayanan" },
  { title: "Guntur Kaaram", year: 2024, wiki: "Guntur Kaaram", hero: "Mahesh Babu", music: "Thaman S" },
  { title: "Salaar", year: 2023, wiki: "Salaar: Part 1 – Ceasefire", also: ["Salaar Ceasefire"], hero: "Prabhas", music: "Ravi Basrur" },
  { title: "Hi Nanna", year: 2023, wiki: "Hi Nanna", hero: "Nani", music: "Hesham Abdul Wahab" },
  { title: "Baby", year: 2023, wiki: "Baby (2023 Indian film)", hero: "Anand Deverakonda", music: "Vijai Bulganin" },
  { title: "RRR", year: 2022, wiki: "RRR (film)", hero: "Ram Charan", music: "M. M. Keeravani" },
  { title: "Sita Ramam", year: 2022, wiki: "Sita Ramam", hero: "Dulquer Salmaan", music: "Vishal Chandrashekhar" },
];
