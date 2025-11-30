// migrations/20251101_create_tables.js
exports.up = function(knex) {
  return knex.schema
    .createTable('announcements', table => {
      table.increments('id').primary();
      table.string('title').notNullable();
      table.text('body').notNullable();
      table.string('ward').nullable(); // optional ward / area
      table.string('language').defaultTo('en'); // e.g., en, hi, kn
      table.string('status').defaultTo('pending'); // pending, approved, rejected
      table.string('photo_url').nullable();
      table.timestamp('created_at').defaultTo(knex.fn.now());
    })
    .createTable('reports', table => {
      table.increments('id').primary();
      table.string('location').nullable();
      table.text('description').notNullable();
      table.string('status').defaultTo('open'); // open, closed
      table.timestamp('created_at').defaultTo(knex.fn.now());
    })
    .createTable('pincode_cache', table => {
      table.string('pincode').primary();
      table.json('data');
      table.timestamp('fetched_at').defaultTo(knex.fn.now());
    });
};

exports.down = function(knex) {
  return knex.schema
    .dropTableIfExists('pincode_cache')
    .dropTableIfExists('reports')
    .dropTableIfExists('announcements');
};
