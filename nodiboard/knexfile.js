// knexfile.js
module.exports = {
  development: {
    client: 'sqlite3',
    connection: {
      filename: process.env.DATABASE_FILE || './data/db.sqlite'
    },
    useNullAsDefault: true,
    migrations: {
      directory: './migrations'
    }
  }
};
