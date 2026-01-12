const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const ObjectId = mongoose.ObjectId;

const User = new Schema({
       email : { type : String,  unique:true} ,
       password : String ,
       name : String

});

const Todo = new Schema({
         title : String,
         done : Boolean ,
         userId : ObjectId
}) 

//collection where to be put , schema of the model
const UserModel = mongoose.model('Users', User); 
const TodoModel = mongoose.model('Todos', Todo);


module.exports = {
       UserModel : UserModel ,
       TodoModel : TodoModel
}
