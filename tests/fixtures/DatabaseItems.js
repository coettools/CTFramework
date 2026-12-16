const kinds = ["Armour", "Weapons", "Jewellery", "Flasks", "Skills", "Supports", "Passives", "Monsters", "Areas", "Currency"];
const materials = ["Iron", "Oak", "Silver", "Drakeskin", "Bone", "Amber", "Obsidian", "Velvet", "Copper", "Ivory", "Granite", "Feathered", "Gilded", "Woven", "Runed", "Plated", "Hollow", "Keen", "Solemn", "Ancient"];
const shapes = ["Boots", "Helm", "Mantle", "Gloves", "Shield", "Blade", "Staff", "Ring", "Amulet", "Belt"];

// 10 groups of 10 groups of 50 items: 5,000 items in three levels.
export const DatabaseItems = kinds.map((kind, kindIndex) => ({
  Id: `kind-${kindIndex}`,
  Label: kind,
  Href: `?item=kind-${kindIndex}`,
  Count: 500,
  Items: shapes.map((shape, shapeIndex) => ({
    Id: `group-${kindIndex}-${shapeIndex}`,
    Label: `${shape} of ${kind}`,
    Href: `?item=group-${kindIndex}-${shapeIndex}`,
    Count: 50,
    Items: Array.from({ length: 50 }, (_, index) => ({
      Id: `item-${kindIndex}-${shapeIndex}-${index}`,
      Label: `${materials[index % 20]} ${shape} ${index + 1}${index % 17 === 3 ? " with a name that goes on for longer than the column is wide" : ""}`,
      Detail: String(1 + ((index * 7) % 90)),
      Href: `?item=item-${kindIndex}-${shapeIndex}-${index}`,
    })),
  })),
}));

export const DatabaseGroups = DatabaseItems.flatMap((kind) => [kind.Id, ...kind.Items.map((group) => group.Id)]);
