const sequelize = require('sequelize');

const connection = new sequelize.Sequelize('chatDB', 'root', 'Mysql25', {
    host: 'localhost',
    dialect: 'mysql',
    dialectOptions: {
        allowPublicKeyRetrieval: true,
    },
});


(async () => {
    try {
        await connection.authenticate();
        console.log("Connection successful");

    }
    catch (err) {
        console.log(err)
    }
})();


module.exports = connection;
