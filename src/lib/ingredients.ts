import products from '@/content/product-ingredients.json';
import type { Locale } from './i18n';

// Source: Investigacion/ARTISANO - Informacion de productos y empaques.xlsx,
// PRODUCTOS F7:G13. English is transcribed; Spanish is a translation for review.
const dough = 'Masa de empanada (sal yodada [sal, silicato de calcio (antiaglomerante), dextrosa, yoduro de potasio], harina de maíz [harina de maíz blanco enriquecida con hierro (fumarato ferroso), niacina, tiamina, riboflavina y ácido fólico], agua, vinagre blanco [vinagre blanco diluido con agua a una acidez del 5 % (50 grains)], almidón de tapioca, harina de maíz blanco precocida [enriquecida con niacina, hierro, riboflavina, tiamina y ácido fólico])';
const sauce = 'salsa de tomate (concentrado de tomate [tomates], sal, ácido cítrico, pimiento rojo en polvo, dextrosa, especias, saborizante natural)';
const mustard = 'mostaza (agua, vinagre orgánico, semilla de mostaza orgánica, sal, cúrcuma orgánica, pimentón orgánico)';
const translations = {
  traditional: 'Agua, maíz blanco (hominy), sal yodada (sal, silicato de calcio [antiaglomerante], dextrosa, yoduro de potasio).',
  cheese: 'Agua, queso mozzarella (leche pasteurizada cultivada, sal, enzimas kosher, celulosa en polvo), maíz blanco (hominy), mantequilla de crema dulce con sal (crema [leche], sal), queso duro madurado (leche cruda, sal y cuajo).',
  beef: `${dough}, carne de res desmechada (carne de res, almidón de maíz, almidón de arroz, sal, azúcar, grasa de res, caldo de res, cebolla en polvo, extracto de malta, ajo deshidratado, ajo en polvo), cebolla larga, papas, tomates, pimiento, aceite vegetal (aceite de canola, aceite de cártamo), ${sauce}, ${mustard}, ajo, sal, achiote (semilla de achiote), pimienta negra, comino molido.`,
  chicken: `${dough}, pechuga de pollo sin hueso ni piel, cebolla larga, mayonesa de aceite de aguacate (aceite de aguacate, agua filtrada, yemas de huevo, huevos enteros orgánicos, vinagre blanco destilado orgánico, mostaza orgánica [vinagre orgánico destilado, agua, semilla de mostaza orgánica, sal, especias orgánicas], sal, extracto de romero orgánico), tomates, pimiento, aceite vegetal (aceite de canola, aceite de cártamo), ${sauce}, sal, ${mustard}, ajo, achiote (semilla de achiote), comino molido, pimienta negra.`,
};

export function ingredientProducts(locale: Locale) {
  return products.map(product => {
    const recipe = product.slug.includes('pollo') ? 'chicken' : product.slug.includes('carne') ? 'beef' : product.slug.includes('queso') ? 'cheese' : 'traditional';
    return { ...product, title: product.name[locale], ingredients: locale === 'en' ? product.ingredientsEn : translations[recipe],
      allergen: product.declaredAllergen === 'milk' ? (locale === 'es' ? 'Alérgeno declarado: leche' : 'Declared allergen: milk') : product.declaredAllergen === 'egg' ? (locale === 'es' ? 'Alérgeno declarado: huevo' : 'Declared allergen: egg') : (locale === 'es' ? 'Alérgenos por confirmar' : 'Allergens awaiting confirmation'),
      image: `/images/products/scenes/${product.slug}.jpeg`,
    };
  });
}

export const ingredientHighlights = [
  { id: 'maiz', es: ['Maíz', 'El punto de partida de nuestras recetas.', 'Las arepas llevan maíz blanco (hominy). La masa de las empanadas incluye harinas de maíz blanco.'], en: ['Corn', 'Where our recipes begin.', 'Our arepas contain white hominy corn. The empanada dough includes white corn flours.'] },
  { id: 'mozzarella', es: ['Mozzarella', 'En el corazón de las arepas de queso.', 'Presente en la arepa de queso y en su versión mini. Su composición incluye leche.'], en: ['Mozzarella', 'At the heart of our cheese arepas.', 'Found in the cheese arepa and its mini version. Its composition includes milk.'] },
  { id: 'queso-madurado', es: ['Queso madurado', 'Un segundo queso en la receta.', 'El queso duro madurado acompaña a la mozzarella en ambas presentaciones de arepa de queso.'], en: ['Aged cheese', 'A second cheese in the recipe.', 'Aged hard cheese joins mozzarella in both cheese arepa sizes.'] },
  { id: 'carne', es: ['Carne de res', 'El relleno de las empanadas de carne.', 'La receta utiliza carne de res desmechada y se comparte con la presentación mini.'], en: ['Beef', 'The filling in our beef empanadas.', 'The recipe uses shredded beef and is shared with the mini version.'] },
  { id: 'pollo', es: ['Pollo', 'El relleno de las empanadas de pollo.', 'Pechuga de pollo sin hueso ni piel, tanto en la empanada de pollo como en la mini.'], en: ['Chicken', 'The filling in our chicken empanadas.', 'Boneless, skinless chicken breast in both the chicken empanada and the mini version.'] },
  { id: 'papa', es: ['Papa', 'Parte del relleno de carne.', 'Las papas forman parte de la receta de las empanadas de carne, en sus dos tamaños.'], en: ['Potato', 'Part of the beef filling.', 'Potatoes are included in the beef empanada recipe, in both sizes.'] },
  { id: 'tomate', es: ['Tomate', 'En los rellenos de nuestras empanadas.', 'Los tomates y la salsa de tomate aparecen en las recetas de carne y de pollo.'], en: ['Tomato', 'In our empanada fillings.', 'Tomatoes and tomato sauce appear in both the beef and chicken recipes.'] },
  { id: 'cebolla-larga', es: ['Cebolla larga', 'Un ingrediente que comparten los rellenos.', 'La receta de empanadas de carne y la de pollo incluyen cebolla larga.'], en: ['Spring onion', 'An ingredient shared by our fillings.', 'Both the beef and chicken empanada recipes include spring onions.'] },
] as const;

export const ingredientPageCopy = {
  es: { title: 'El sabor empieza aquí.', intro: 'Conoce los ingredientes de nuestras arepas y empanadas. Cada receta tiene su propia combinación.', heading: 'Dentro de nuestras recetas', overview: 'Estos son algunos de sus ingredientes principales. Más abajo encontrarás la composición completa de cada presentación.', recipes: 'Cada producto, su receta.', recipesIntro: 'Abre una presentación para consultar su lista completa de ingredientes y los alérgenos declarados.', ingredients: 'Ingredientes', allergens: 'Información de alérgenos', note: 'Si tienes alergias alimentarias, revisa siempre la etiqueta del empaque antes de consumir. Una información pendiente no significa ausencia de alérgenos.', action: 'Explorar productos', all: 'Ver ingredientes por producto', home: 'Maíz, quesos y rellenos con su propia receta. Conoce los ingredientes de nuestras siete presentaciones y consulta sus alérgenos.' },
  en: { title: 'Flavor starts here.', intro: 'Discover what goes into our arepas and empanadas. Every recipe has its own combination.', heading: 'Inside our recipes', overview: 'Here are some of their main ingredients. Find the full composition of each product below.', recipes: 'Every product, its own recipe.', recipesIntro: 'Open a product to read its full ingredient list and declared allergens.', ingredients: 'Ingredients', allergens: 'Allergen information', note: 'If you have food allergies, always check the package label before consuming. Pending information does not mean an absence of allergens.', action: 'Explore products', all: 'See ingredients by product', home: 'Corn, cheeses and fillings with their own recipes. Discover the ingredients in our seven products and check their allergens.' },
} as const;
