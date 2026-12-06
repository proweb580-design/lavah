// Демо-каталог. Сейчас его читает server/services/catalog.ts, на этапе 4 он же наполнит БД через seed.
import { sum } from "../lib/money"
import type { Category, Localized, OptionGroup, Product, ProductSize, Promotion } from "../lib/types"

const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=75`

const t = (ru: string, uz: string, en: string): Localized => ({ ru, uz, en })
const same = (name: string) => t(name, name, name)

export const categories: Category[] = [
  { slug: "burgers", name: t("Бургеры", "Burgerlar", "Burgers"), image: img("photo-1568901346375-23c9450c58cd") },
  { slug: "lavash", name: t("Лаваши", "Lavashlar", "Lavash"), image: img("photo-1778168199427-4e839943d20f") },
  { slug: "fries", name: t("Картошка фри", "Kartoshka fri", "Fries"), image: img("photo-1630384060421-cb20d0e0649d") },
  { slug: "snacks", name: t("Закуски", "Gazaklar", "Snacks"), image: img("photo-1639024471283-03518883512d") },
  { slug: "drinks", name: t("Напитки", "Ichimliklar", "Drinks"), image: img("photo-1629654613528-5d0a2e4166de") },
  { slug: "combo", name: t("Комбо", "Kombo", "Combos"), image: img("photo-1561758033-d89a9ad46330") },
]

// --- Допы -----------------------------------------------------------------

const burgerExtras: OptionGroup = {
  id: "burger-extras",
  name: t("Добавить в бургер", "Burgerga qoʻshish", "Add to burger"),
  max: 5,
  options: [
    { id: "extra-cheese", name: t("Сыр чеддер", "Chedder pishlogʻi", "Cheddar cheese"), price: sum(5000), isAvailable: true },
    { id: "extra-patty", name: t("Ещё котлета", "Qoʻshimcha kotlet", "Extra patty"), price: sum(15000), isAvailable: true },
    { id: "bacon", name: t("Бекон", "Bekon", "Bacon"), price: sum(9000), isAvailable: true },
    { id: "jalapeno", name: t("Халапеньо", "Xalapenyo", "Jalapeño"), price: sum(4000), isAvailable: true },
    { id: "pickles", name: t("Маринованные огурцы", "Tuzlangan bodring", "Pickles"), price: sum(3000), isAvailable: true },
    { id: "fried-onion", name: t("Жареный лук", "Qovurilgan piyoz", "Crispy onion"), price: sum(4000), isAvailable: true },
  ],
}

const lavashExtras: OptionGroup = {
  id: "lavash-extras",
  name: t("Добавить в лаваш", "Lavashga qoʻshish", "Add to lavash"),
  max: 4,
  options: [
    { id: "lavash-cheese", name: t("Сыр", "Pishloq", "Cheese"), price: sum(5000), isAvailable: true },
    { id: "lavash-meat", name: t("Больше мяса", "Koʻproq goʻsht", "Extra meat"), price: sum(12000), isAvailable: true },
    { id: "lavash-fries", name: t("Картошка внутри", "Ichida kartoshka", "Fries inside"), price: sum(4000), isAvailable: true },
    { id: "lavash-jalapeno", name: t("Халапеньо", "Xalapenyo", "Jalapeño"), price: sum(4000), isAvailable: true },
  ],
}

const sauces: OptionGroup = {
  id: "sauces",
  name: t("Соусы", "Souslar", "Sauces"),
  max: 3,
  options: [
    { id: "sauce-cheese", name: t("Сырный", "Pishloqli", "Cheese"), price: sum(3000), isAvailable: true },
    { id: "sauce-garlic", name: t("Чесночный", "Sarimsoqli", "Garlic"), price: sum(3000), isAvailable: true },
    { id: "sauce-bbq", name: t("Барбекю", "Barbekyu", "BBQ"), price: sum(3000), isAvailable: true },
    { id: "sauce-ketchup", name: t("Кетчуп", "Ketchup", "Ketchup"), price: sum(2000), isAvailable: true },
  ],
}

// --- Размеры --------------------------------------------------------------

const one = (price: number): ProductSize[] => [
  { id: "regular", name: t("Стандарт", "Standart", "Regular"), price: sum(price), isDefault: true },
]
const lavashSizes = (std: number, big: number): ProductSize[] => [
  { id: "standard", name: t("Стандарт", "Standart", "Regular"), price: sum(std), isDefault: true },
  { id: "big", name: t("Большой", "Katta", "Large"), price: sum(big) },
]
const smlSizes = (s: number, m: number, l: number): ProductSize[] => [
  { id: "s", name: t("Маленькая", "Kichik", "Small"), price: sum(s) },
  { id: "m", name: t("Средняя", "Oʻrta", "Medium"), price: sum(m), isDefault: true },
  { id: "l", name: t("Большая", "Katta", "Large"), price: sum(l) },
]
const drinkSizes = (small: number, big: number): ProductSize[] => [
  { id: "0-5", name: t("0,5 л", "0,5 l", "0.5 L"), price: sum(small), isDefault: true },
  { id: "1-0", name: t("1 л", "1 l", "1 L"), price: sum(big) },
]
const pieces = (list: [number, number][]): ProductSize[] =>
  list.map(([count, price], i) => ({
    id: `${count}pcs`,
    name: t(`${count} шт`, `${count} dona`, `${count} pcs`),
    price: sum(price),
    isDefault: i === 0,
  }))

type Draft = Omit<Product, "id" | "comboItems" | "isAvailable" | "isNew" | "isPopular" | "isSpicy"> &
  Partial<Pick<Product, "comboItems" | "isAvailable" | "isNew" | "isPopular" | "isSpicy">>

const p = (d: Draft): Product => ({
  id: d.slug,
  comboItems: [],
  isAvailable: true,
  isNew: false,
  isPopular: false,
  isSpicy: false,
  ...d,
})

export const products: Product[] = [
  // Бургеры
  p({
    slug: "classic-burger", category: "burgers", name: same("Classic Burger"),
    description: t(
      "Говяжья котлета на гриле, свежий салат, томаты, маринованный огурец и фирменный соус в мягкой булочке бриошь.",
      "Grilda pishirilgan mol goʻshti kotleti, yangi salat, pomidor, tuzlangan bodring va maxsus sous yumshoq brios bulochkada.",
      "Flame-grilled beef patty, fresh lettuce, tomato, pickles and house sauce in a soft brioche bun."),
    image: img("photo-1568901346375-23c9450c58cd"), sizes: one(32000), optionGroups: [burgerExtras, sauces], isPopular: true,
  }),
  p({
    slug: "cheeseburger", category: "burgers", name: same("Cheeseburger"),
    description: t(
      "Сочная говяжья котлета, двойной чеддер, лук, огурчики, кетчуп и горчица.",
      "Shirali mol goʻshti kotleti, ikki qavat chedder, piyoz, bodring, ketchup va xantal.",
      "Juicy beef patty, double cheddar, onion, pickles, ketchup and mustard."),
    image: img("photo-1757834787931-ddd70f3379a5"), sizes: one(36000), optionGroups: [burgerExtras, sauces], isPopular: true,
  }),
  p({
    slug: "double-cheeseburger", category: "burgers", name: same("Double Cheeseburger"),
    description: t(
      "Две говяжьи котлеты, два слоя чеддера, хрустящий лук и соус. Для настоящего голода.",
      "Ikkita mol goʻshti kotleti, ikki qavat chedder, qarsildoq piyoz va sous. Haqiqiy ochlik uchun.",
      "Two beef patties, two layers of cheddar, crispy onion and sauce. For real hunger."),
    image: img("photo-1572802419224-296b0aeee0d9"), sizes: one(52000), optionGroups: [burgerExtras, sauces], isPopular: true,
  }),
  p({
    slug: "chicken-burger", category: "burgers", name: same("Chicken Burger"),
    description: t(
      "Хрустящее куриное филе в панировке, капустный салат и сливочный соус.",
      "Qarsildoq panirovkadagi tovuq filesi, karam salati va qaymoqli sous.",
      "Crispy breaded chicken fillet, coleslaw and creamy sauce."),
    image: img("photo-1760533536289-9e4106eaf62e"), sizes: one(34000), optionGroups: [burgerExtras, sauces],
  }),
  p({
    slug: "spicy-burger", category: "burgers", name: same("Spicy Burger"),
    description: t(
      "Говяжья котлета, перец халапеньо, острый соус шрирача и пеппер-джек. Остро по-настоящему.",
      "Mol goʻshti kotleti, xalapenyo qalampiri, achchiq shriracha sousi va pepper-jek pishlogʻi. Haqiqatan achchiq.",
      "Beef patty, jalapeños, sriracha sauce and pepper jack. Properly hot."),
    image: img("photo-1610970878459-a0e464d7592b"), sizes: one(38000), optionGroups: [burgerExtras, sauces], isSpicy: true, isNew: true,
  }),
  p({
    slug: "bbq-burger", category: "burgers", name: same("BBQ Burger"),
    description: t(
      "Говяжья котлета, бекон, луковые кольца, чеддер и дымный соус барбекю.",
      "Mol goʻshti kotleti, bekon, piyoz halqalari, chedder va dudlangan barbekyu sousi.",
      "Beef patty, bacon, onion rings, cheddar and smoky BBQ sauce."),
    image: img("photo-1553979459-d2229ba7433b"), sizes: one(42000), optionGroups: [burgerExtras, sauces], isNew: true,
  }),

  // Лаваши
  p({
    slug: "classic-lavash", category: "lavash", name: t("Classic Lavash", "Klassik lavash", "Classic Lavash"),
    description: t(
      "Говядина с гриля, свежие овощи, картошка фри и чесночный соус в тонком лаваше.",
      "Grildagi mol goʻshti, yangi sabzavotlar, kartoshka fri va sarimsoqli sous yupqa lavashda.",
      "Grilled beef, fresh vegetables, fries and garlic sauce wrapped in thin lavash."),
    image: img("photo-1778168199427-4e839943d20f"), sizes: lavashSizes(30000, 38000), optionGroups: [lavashExtras], isPopular: true,
  }),
  p({
    slug: "cheese-lavash", category: "lavash", name: t("Cheese Lavash", "Pishloqli lavash", "Cheese Lavash"),
    description: t(
      "Классический лаваш с тянущимся сыром моцарелла и сырным соусом.",
      "Choʻziluvchan motsarella va pishloqli sousli klassik lavash.",
      "Classic lavash with stretchy mozzarella and cheese sauce."),
    image: img("photo-1626700051175-6818013e1d4f"), sizes: lavashSizes(34000, 42000), optionGroups: [lavashExtras],
  }),
  p({
    slug: "spicy-lavash", category: "lavash", name: t("Spicy Lavash", "Achchiq lavash", "Spicy Lavash"),
    description: t(
      "Говядина, халапеньо, острый томатный соус и свежие овощи.",
      "Mol goʻshti, xalapenyo, achchiq pomidor sousi va yangi sabzavotlar.",
      "Beef, jalapeños, hot tomato sauce and fresh vegetables."),
    image: img("photo-1562059390-a761a084768e"), sizes: lavashSizes(33000, 41000), optionGroups: [lavashExtras], isSpicy: true,
  }),
  p({
    slug: "chicken-lavash", category: "lavash", name: t("Chicken Lavash", "Tovuqli lavash", "Chicken Lavash"),
    description: t(
      "Куриное филе с гриля, томаты, огурцы, картошка фри и сливочный соус.",
      "Grildagi tovuq filesi, pomidor, bodring, kartoshka fri va qaymoqli sous.",
      "Grilled chicken, tomato, cucumber, fries and creamy sauce."),
    image: img("photo-1760888548893-bc2f7e09e972"), sizes: lavashSizes(30000, 38000), optionGroups: [lavashExtras], isPopular: true,
  }),

  // Картошка
  p({
    slug: "french-fries", category: "fries", name: t("French Fries", "Kartoshka fri", "French Fries"),
    description: t(
      "Хрустящая картошка фри с морской солью.",
      "Dengiz tuzi bilan qarsildoq kartoshka fri.",
      "Crispy fries with sea salt."),
    image: img("photo-1630384060421-cb20d0e0649d"), sizes: smlSizes(14000, 18000, 22000), optionGroups: [sauces], isPopular: true,
  }),
  p({
    slug: "cheese-fries", category: "fries", name: t("Cheese Fries", "Pishloqli fri", "Cheese Fries"),
    description: t(
      "Картошка фри под горячим сырным соусом, с беконом и зелёным луком.",
      "Issiq pishloqli sous, bekon va koʻk piyoz bilan kartoshka fri.",
      "Fries under hot cheese sauce with bacon and green onion."),
    image: img("photo-1639744210631-209fce3e256c"), sizes: one(26000), optionGroups: [sauces], isNew: true,
  }),

  // Закуски
  p({
    slug: "nuggets", category: "snacks", name: t("Nuggets", "Naggetslar", "Nuggets"),
    description: t(
      "Нежные кусочки куриного филе в хрустящей панировке.",
      "Qarsildoq panirovkadagi yumshoq tovuq filesi boʻlakchalari.",
      "Tender chicken pieces in a crispy coating."),
    image: img("photo-1562967916-eb82221dfb92"), sizes: pieces([[6, 22000], [9, 30000], [12, 38000]]), optionGroups: [sauces], isPopular: true,
  }),
  p({
    slug: "chicken-strips", category: "snacks", name: t("Chicken Strips", "Tovuq stripslari", "Chicken Strips"),
    description: t(
      "Полоски куриного филе в пряной панировке.",
      "Ziravorli panirovkadagi tovuq filesi tilimlari.",
      "Chicken fillet strips in a spiced coating."),
    image: img("photo-1605291581926-df4bf7ee3e89"), sizes: pieces([[3, 25000], [5, 38000]]), optionGroups: [sauces],
  }),
  p({
    slug: "onion-rings", category: "snacks", name: t("Onion Rings", "Piyoz halqalari", "Onion Rings"),
    description: t(
      "Золотистые луковые кольца в пивном кляре.",
      "Pivo xamiridagi tillarang piyoz halqalari.",
      "Golden onion rings in beer batter."),
    image: img("photo-1639024471283-03518883512d"), sizes: one(18000), optionGroups: [sauces],
  }),

  // Напитки
  p({
    slug: "coca-cola", category: "drinks", name: same("Coca-Cola"),
    description: t("Охлаждённая, со льдом.", "Muzli, sovutilgan.", "Ice cold."),
    image: img("photo-1629654613528-5d0a2e4166de"), sizes: drinkSizes(9000, 14000), optionGroups: [], isPopular: true,
  }),
  p({
    slug: "fanta", category: "drinks", name: same("Fanta"),
    description: t("Апельсиновая газировка, охлаждённая.", "Apelsinli gazli ichimlik, sovutilgan.", "Orange soda, chilled."),
    image: img("photo-1566846128021-b940b0eec910"), sizes: drinkSizes(9000, 14000), optionGroups: [],
  }),
  p({
    slug: "sprite", category: "drinks", name: same("Sprite"),
    description: t("Лимон и лайм, охлаждённая.", "Limon va laym, sovutilgan.", "Lemon-lime, chilled."),
    image: img("photo-1717439062391-1c2932e1c051"), sizes: drinkSizes(9000, 14000), optionGroups: [],
  }),
  p({
    slug: "water", category: "drinks", name: t("Вода", "Suv", "Water"),
    description: t("Питьевая вода без газа.", "Gazsiz ichimlik suvi.", "Still drinking water."),
    image: img("photo-1616118132534-381148898bb4"), sizes: drinkSizes(5000, 7000), optionGroups: [],
  }),
  p({
    slug: "juice", category: "drinks", name: t("Сок", "Sharbat", "Juice"),
    description: t("Апельсиновый сок 100%.", "100% apelsin sharbati.", "100% orange juice."),
    image: img("photo-1600271886742-f049cd451bba"), sizes: drinkSizes(12000, 18000), optionGroups: [],
  }),

  // Комбо
  p({
    slug: "burger-combo", category: "combo", name: same("Burger Combo"),
    description: t(
      "Classic Burger, картошка фри средняя и Coca-Cola 0,5 л. Выгоднее, чем по отдельности.",
      "Classic Burger, oʻrta kartoshka fri va Coca-Cola 0,5 l. Alohida olgandan arzonroq.",
      "Classic Burger, medium fries and Coca-Cola 0.5 L. Cheaper than buying separately."),
    image: img("photo-1561758033-d89a9ad46330"), sizes: one(52000), optionGroups: [sauces], isPopular: true,
    comboItems: [
      { name: same("Classic Burger"), quantity: 1 },
      { name: t("Картошка фри, средняя", "Kartoshka fri, oʻrta", "Medium fries"), quantity: 1 },
      { name: t("Coca-Cola 0,5 л", "Coca-Cola 0,5 l", "Coca-Cola 0.5 L"), quantity: 1 },
    ],
  }),
  p({
    slug: "double-combo", category: "combo", name: same("Double Combo"),
    description: t(
      "Double Cheeseburger, большая картошка фри и напиток 0,5 л.",
      "Double Cheeseburger, katta kartoshka fri va 0,5 l ichimlik.",
      "Double Cheeseburger, large fries and a 0.5 L drink."),
    image: img("photo-1594212699903-ec8a3eca50f5"), sizes: one(72000), optionGroups: [sauces],
    comboItems: [
      { name: same("Double Cheeseburger"), quantity: 1 },
      { name: t("Картошка фри, большая", "Kartoshka fri, katta", "Large fries"), quantity: 1 },
      { name: t("Напиток 0,5 л", "Ichimlik 0,5 l", "Drink 0.5 L"), quantity: 1 },
    ],
  }),
  p({
    slug: "chicken-combo", category: "combo", name: same("Chicken Combo"),
    description: t(
      "Chicken Burger, 6 наггетсов, картошка фри и напиток.",
      "Chicken Burger, 6 dona naggets, kartoshka fri va ichimlik.",
      "Chicken Burger, 6 nuggets, fries and a drink."),
    image: img("photo-1768204039907-77a974159ef0"), sizes: one(62000), optionGroups: [sauces], isNew: true,
    comboItems: [
      { name: same("Chicken Burger"), quantity: 1 },
      { name: t("Наггетсы 6 шт", "Naggets 6 dona", "Nuggets, 6 pcs"), quantity: 1 },
      { name: t("Картошка фри, средняя", "Kartoshka fri, oʻrta", "Medium fries"), quantity: 1 },
      { name: t("Напиток 0,5 л", "Ichimlik 0,5 l", "Drink 0.5 L"), quantity: 1 },
    ],
  }),
  p({
    slug: "family-box", category: "combo", name: same("Family Box"),
    description: t(
      "Четыре бургера на выбор шефа, две большие картошки, 9 наггетсов и четыре напитка. На всю семью.",
      "Oshpaz tanlovidagi toʻrtta burger, ikkita katta kartoshka, 9 dona naggets va toʻrtta ichimlik. Butun oila uchun.",
      "Four chef's-choice burgers, two large fries, 9 nuggets and four drinks. Feeds the whole family."),
    image: img("photo-1767065626922-c3928cabbe27"), sizes: one(199000), optionGroups: [sauces], isPopular: true,
    comboItems: [
      { name: t("Бургер", "Burger", "Burger"), quantity: 4 },
      { name: t("Картошка фри, большая", "Kartoshka fri, katta", "Large fries"), quantity: 2 },
      { name: t("Наггетсы 9 шт", "Naggets 9 dona", "Nuggets, 9 pcs"), quantity: 1 },
      { name: t("Напиток 0,5 л", "Ichimlik 0,5 l", "Drink 0.5 L"), quantity: 4 },
    ],
  }),
]

export const promotions: Promotion[] = [
  {
    id: "free-delivery",
    title: t("Бесплатная доставка от 150 000 сум", "150 000 soʻmdan bepul yetkazib berish", "Free delivery over 150,000 UZS"),
    text: t("Заказывайте больше и не платите за доставку.", "Koʻproq buyurtma bering, yetkazib berishga toʻlamang.", "Order more and skip the delivery fee."),
    image: img("photo-1763689389824-dd2cea2e5772"),
    href: "/menu",
  },
  {
    id: "lavah10",
    title: t("−10% на первый заказ", "Birinchi buyurtmaga −10%", "10% off your first order"),
    text: t("Промокод LAVAH10 при оформлении.", "Rasmiylashtirishda LAVAH10 promokodi.", "Use code LAVAH10 at checkout."),
    image: img("photo-1551782450-a2132b4ba21d"),
    href: "/menu/burgers",
  },
  {
    id: "family",
    title: t("Family Box на выходных", "Dam olish kunlari Family Box", "Family Box for the weekend"),
    text: t("Четыре бургера, картошка, наггетсы и напитки в одной коробке.", "Bitta qutida toʻrtta burger, kartoshka, naggets va ichimliklar.", "Four burgers, fries, nuggets and drinks in one box."),
    image: img("photo-1767065626922-c3928cabbe27"),
    href: "/product/family-box",
  },
]

