const modelGroups = [
  require('./UserModel'),
  require('./VendorModel'),
  require('./CatalogModel'),
  require('./PromotionModel'),
  require('./CartWishlistModel'),
  require('./OrderModel'),
  require('./FulfillmentSupportModel'),
  require('./EngagementModel'),
];

const models = Object.assign({}, ...modelGroups);
const entities = Object.values(models);
const relations = require('./relations');

for (const entity of entities) {
  const entityRelations = relations[entity.options.name];
  if (entityRelations) entity.options.relations = entityRelations;
}

module.exports = { ...models, entities };
