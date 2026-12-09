export const photoUrl = (id: string, width = 1400) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;

export type PortfolioPhoto = {
  id: string;
  title: string;
  category: string;
  location: string;
  image: string;
  ratio: "portrait" | "landscape" | "square";
};

export const portfolio: PortfolioPhoto[] = [
  { id: "p1", title: "The quiet before", category: "Weddings", location: "Orcas Island, WA", image: "photo-1537633552985-df8429e8048b", ratio: "portrait" },
  { id: "p2", title: "A summer kind of love", category: "Couples", location: "Portland, OR", image: "photo-1519741497674-611481863552", ratio: "landscape" },
  { id: "p3", title: "Between the lines", category: "Portraits", location: "Seattle, WA", image: "photo-1534528741775-53994a69daeb", ratio: "portrait" },
  { id: "p4", title: "After the final whistle", category: "Sports", location: "Tacoma, WA", image: "photo-1461896836934-ffe607ba8211", ratio: "landscape" },
  { id: "p5", title: "A day all your own", category: "Graduations", location: "Eugene, OR", image: "photo-1523050854058-8df90110c9f1", ratio: "portrait" },
  { id: "p6", title: "Sunday, in the city", category: "Commercial", location: "Portland, OR", image: "photo-1441986300917-64674bd600d8", ratio: "landscape" },
  { id: "p7", title: "All of us, here", category: "Events", location: "Bend, OR", image: "photo-1511795409834-ef04bbd61622", ratio: "landscape" },
  { id: "p8", title: "Soft light / strong women", category: "Portraits", location: "Seattle, WA", image: "photo-1524504388940-b1c1722653e1", ratio: "portrait" },
  { id: "p9", title: "Golden, always", category: "Couples", location: "Columbia Gorge, OR", image: "photo-1511285560929-80b456fea0bc", ratio: "landscape" },
  { id: "p10", title: "First light, first look", category: "Weddings", location: "Hood River, OR", image: "photo-1519225421980-715cb0215aed", ratio: "portrait" },
  { id: "p11", title: "Made of motion", category: "Sports", location: "Seattle, WA", image: "photo-1531415074968-036ba1b575da", ratio: "landscape" },
  { id: "p12", title: "The good kind of chaos", category: "Events", location: "Portland, OR", image: "photo-1492684223066-81342ee5ff30", ratio: "portrait" },
];

export const categories = [
  "All work",
  "Portraits",
  "Weddings",
  "Graduations",
  "Couples",
  "Events",
  "Sports",
  "Commercial",
];

export const sessionTypes = [
  "Portrait session",
  "Wedding",
  "Graduation",
  "Couples",
  "Event coverage",
  "Sports",
  "Commercial",
];

export const demoGallery = [
  { id: "g1", image: "photo-1537633552985-df8429e8048b", alt: "Newlyweds sharing a quiet moment" },
  { id: "g2", image: "photo-1519741497674-611481863552", alt: "Wedding party gathered outdoors" },
  { id: "g3", image: "photo-1519225421980-715cb0215aed", alt: "Bride and groom in a sunlit garden" },
  { id: "g4", image: "photo-1511285560929-80b456fea0bc", alt: "Couple dancing beneath warm lights" },
  { id: "g5", image: "photo-1511795409834-ef04bbd61622", alt: "Friends celebrating together" },
  { id: "g6", image: "photo-1519741497674-611481863552", alt: "A celebration at golden hour" },
];
