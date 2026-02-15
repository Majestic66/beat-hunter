import { Talent, Genre, Personality } from '../types';

function slugify(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// Minimal partial Talent descriptors for the French roster
export const FRENCH_ARTISTS: Partial<Talent>[] = [
  { name: 'Léo Vossière', genre: Genre.Electro, bio: 'Électro-pop mélancolique', avatar: `/artist-photos/france/${slugify('Léo Vossière')}.jpg` },
  { name: 'Clara Luneau', genre: Genre.Folk, bio: 'Indie folk cinématographique', avatar: `/artist-photos/france/${slugify('Clara Luneau')}.jpg` },
  { name: 'Malik Solère', genre: Genre.Trap, bio: 'Rap cloud / trap mélodique', avatar: `/artist-photos/france/${slugify('Malik Solère')}.jpg` },
  { name: 'Aurore Valtier', genre: Genre.Pop, bio: 'Chanson française moderne / soul', avatar: `/artist-photos/france/${slugify('Aurore Valtier')}.jpg` },
  { name: 'Théo Marivelle', genre: Genre.Electro, bio: 'French touch / nu-disco', avatar: `/artist-photos/france/${slugify("Théo Marivelle")}.jpg` },
  { name: 'June Écarlate', genre: Genre.Electro, bio: 'Dark synthwave / retrowave', avatar: `/artist-photos/france/${slugify('June Écarlate')}.jpg` },
  { name: 'Bastien Kael', genre: Genre.Pop, bio: 'Hyperpop francophone', avatar: `/artist-photos/france/${slugify('Bastien Kael')}.jpg` },
  { name: 'Romane Duvivier', genre: Genre.Pop, bio: 'Variété introspective 2020s', avatar: `/artist-photos/france/${slugify('Romane Duvivier')}.jpg` },
  { name: 'Saphir Nøir', genre: Genre.Trap, bio: 'Drill français / drill mélodique', avatar: `/artist-photos/france/${slugify('Saphir Nøir')}.jpg` },
  { name: 'Elias Corva', genre: Genre.HipHop, bio: 'Lo-fi hip-hop / beatmaking nocturne', avatar: `/artist-photos/france/${slugify('Elias Corva')}.jpg` },
  { name: 'Maëlys Vorace', genre: Genre.Electro, bio: 'Electropunk / glitch-pop', avatar: `/artist-photos/france/${slugify('Maëlys Vorace')}.jpg` },
  { name: 'Victorien Luth', genre: Genre.Jazz, bio: 'Neo-soul / jazz rap', avatar: `/artist-photos/france/${slugify('Victorien Luth')}.jpg` },
  { name: 'Alba Seren', genre: Genre.Pop, bio: 'Dream pop / shoegaze léger', avatar: `/artist-photos/france/${slugify('Alba Seren')}.jpg` },
  { name: 'Noxx Velours', genre: Genre.Pop, bio: 'Dark R&B / alt-trap', avatar: `/artist-photos/france/${slugify('Noxx Velours')}.jpg` },
  { name: 'Gaspard Vif-Argent', genre: Genre.HipHop, bio: 'Rap alternatif / boom bap littéraire', avatar: `/artist-photos/france/${slugify('Gaspard Vif-Argent')}.jpg` },
  { name: 'Lise Amarante', genre: Genre.Pop, bio: 'Chanson à texte / pop baroque', avatar: `/artist-photos/france/${slugify('Lise Amarante')}.jpg` },
  { name: 'Kylian Drift', genre: Genre.Electro, bio: 'Jersey club français / baile funk', avatar: `/artist-photos/france/${slugify('Kylian Drift')}.jpg` },
  { name: 'Solal Ember', genre: Genre.Rock, bio: 'Post-punk revival / cold wave', avatar: `/artist-photos/france/${slugify('Solal Ember')}.jpg` },
  { name: 'Mila Santore', genre: Genre.Electro, bio: 'Italo-disco revival / synth-pop', avatar: `/artist-photos/france/${slugify('Mila Santore')}.jpg` },
  { name: 'Antonin Brume', genre: Genre.Folk, bio: 'Ambient folk / post-rock doux', avatar: `/artist-photos/france/${slugify('Antonin Brume')}.jpg` },
  { name: 'Zélie Tempête', genre: Genre.Punk, bio: 'Punk-pop / pop-punk français', avatar: `/artist-photos/france/${slugify('Zélie Tempête')}.jpg` },
  { name: 'Ruben Kalé', genre: Genre.Afrobeat, bio: 'Afrobeats / amapiano francophone', avatar: `/artist-photos/france/${slugify('Ruben Kalé')}.jpg` },
  { name: 'Iris Moire', genre: Genre.Pop, bio: 'Art-pop expérimental', avatar: `/artist-photos/france/${slugify('Iris Moire')}.jpg` },
  { name: 'Jérémy Sang-Froid', genre: Genre.Metal, bio: 'Trap métal / rage', avatar: `/artist-photos/france/${slugify('Jérémy Sang-Froid')}.jpg` },
  { name: 'Camille Ombre', genre: Genre.Folk, bio: 'Gothic folk / dark folk', avatar: `/artist-photos/france/${slugify('Camille Ombre')}.jpg` },
  { name: 'Enzo Vortex', genre: Genre.HipHop, bio: 'French rap old school 2025', avatar: `/artist-photos/france/${slugify('Enzo Vortex')}.jpg` },
  { name: 'Louane Cristal', genre: Genre.Pop, bio: 'Bedroom pop / indie sleaze', avatar: `/artist-photos/france/${slugify('Louane Cristal')}.jpg` },
  { name: 'Hadrien Lorge', genre: Genre.Jazz, bio: 'Jazztronica / nu jazz', avatar: `/artist-photos/france/${slugify('Hadrien Lorge')}.jpg` },
  { name: 'Véra Silencieuse', genre: Genre.Electro, bio: 'Minimal techno / deep techno', avatar: `/artist-photos/france/${slugify('Véra Silencieuse')}.jpg` },
  { name: 'Soren Astral', genre: Genre.Electro, bio: 'Synthwave narratif / cyberpunk', avatar: `/artist-photos/france/${slugify('Soren Astral')}.jpg` },
  { name: 'Naomie Larme', genre: Genre.HipHop, bio: 'Emo rap / sad trap', avatar: `/artist-photos/france/${slugify('Naomie Larme')}.jpg` },
  { name: 'Augustin Fiel', genre: Genre.Pop, bio: 'Chanson réaliste moderne', avatar: `/artist-photos/france/${slugify('Augustin Fiel')}.jpg` },
  { name: 'Pénélope Étoile Noire', genre: Genre.Electro, bio: 'Witch house / dark pop', avatar: `/artist-photos/france/${slugify('Pénélope Étoile Noire')}.jpg` },
  { name: 'Tancrède Luno', genre: Genre.Rock, bio: 'Rock psychédélique français', avatar: `/artist-photos/france/${slugify('Tancrède Luno')}.jpg` },
  { name: 'Ylanne Mirage', genre: Genre.Electro, bio: 'Future bass / melodic dubstep', avatar: `/artist-photos/france/${slugify('Ylanne Mirage')}.jpg` },
  { name: 'Dorian Cendre', genre: Genre.Trap, bio: 'Rap poétique / cloud rap littéraire', avatar: `/artist-photos/france/${slugify('Dorian Cendre')}.jpg` },
  { name: 'Léonie Brisante', genre: Genre.Rock, bio: 'Grunge pop / riot grrrl', avatar: `/artist-photos/france/${slugify('Léonie Brisante')}.jpg` },
  { name: 'Mathias Ombre claire', genre: Genre.Electro, bio: 'Downtempo / trip-hop français', avatar: `/artist-photos/france/${slugify('Mathias Ombre claire')}.jpg` },
  { name: 'Stella Ferrum', genre: Genre.Metal, bio: 'Metalcore français / screamo', avatar: `/artist-photos/france/${slugify('Stella Ferrum')}.jpg` },
  { name: 'Calixte Néon', genre: Genre.Electro, bio: 'French hyperpop / digicore', avatar: `/artist-photos/france/${slugify('Calixte Néon')}.jpg` },
  { name: 'Alma Vif-Éclat', genre: Genre.Pop, bio: 'Latin pop / reggaeton francophone', avatar: `/artist-photos/france/${slugify('Alma Vif-Éclat')}.jpg` },
  { name: 'Noé Lumen', genre: Genre.Rock, bio: 'Indie rock lumineux / jangle pop', avatar: `/artist-photos/france/${slugify('Noé Lumen')}.jpg` },
  { name: 'Océane Murmure', genre: Genre.Pop, bio: 'ASMR pop / whisper pop', avatar: `/artist-photos/france/${slugify('Océane Murmure')}.jpg` },
  { name: 'Raphaël Ciel Rouge', genre: Genre.Metal, bio: 'Post-hardcore français', avatar: `/artist-photos/france/${slugify('Raphaël Ciel Rouge')}.jpg` },
  { name: 'Esmée Phantom', genre: Genre.Electro, bio: 'Électro dark / witch pop', avatar: `/artist-photos/france/${slugify('Esmée Phantom')}.jpg` },
  { name: 'Lior Safran', genre: Genre.HipHop, bio: 'Oriental trap / rap maghrébin', avatar: `/artist-photos/france/${slugify('Lior Safran')}.jpg` },
  { name: 'Violette Ardoise', genre: Genre.Rock, bio: 'Shoegaze dreamy', avatar: `/artist-photos/france/${slugify('Violette Ardoise')}.jpg` },
  { name: 'Thaddée Blizzard', genre: Genre.Electro, bio: 'Coldpop / glacial indie', avatar: `/artist-photos/france/${slugify('Thaddée Blizzard')}.jpg` },
  { name: 'Salomé Vortex', genre: Genre.Electro, bio: 'Breakbeat / jungle revival', avatar: `/artist-photos/france/${slugify('Salomé Vortex')}.jpg` },
  { name: 'Jules Éphémère', genre: Genre.Pop, bio: 'Variété nostalgique / yéyé 2.0', avatar: `/artist-photos/france/${slugify('Jules Éphémère')}.jpg` }
];

export default FRENCH_ARTISTS;
