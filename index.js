const express = require('express');
const jwt = require('jsonwebtoken');
const JWT_SECRET = "app_by_gaurav" ;
const bcrypt = require('bcrypt');
const { z } = require('zod');

const {UserModel ,TodoModel} = require("./db");
const { default: mongoose } = require('mongoose');

 mongoose.connect("mongodb+srv://grv_05:mongogrv@ghostbase.4gvb7fu.mongodb.net/todo-app-databse")  //connecting with databse credential string...without this ,it tries to insert in ocal databse which it doesnt find in this case

const app = express();

app.use(express.json());

app.post('/signup' , async (req,res)=>{
  
   const password = req.body.password ;
   const email = req.body.email;
   const name = req.body.name;

//   callback based approach 
// const hashPassword = bcrypt.hash(password , 10 , (hash, err)=>{
                              //  hash is hashed data
//    });  

//promise based approach
// for saltRound =0 =>non expensive operation , no need to be awaited
                             // bcrypt.hash(pass , saltRound) more the saltRound ,more the computationally expnesive to crack it   
const hashedPassword   = await bcrypt.hash(password , 10);

    console.log(hashedPassword);
   //below is an asynchronous operation  as it talks to databse but it may be possible that sometimes insertion fails(like what if inserted with non unique email) and hence it needs to be awaited to know the resposne(whethere insertion completed or not )otherwise it'd be hoped that insertion is succesfull but it is not in reality
//    this .insert is an async operation and returns promise and thus needs to be awaited and thus function should be async
    
 console.log(email);
const resp = await  UserModel.create({
   
            email : email ,
            password : hashedPassword ,
            name : name
     })
  console.log(resp);
          res.json({
          message : "You are logged in " 
     })

}) 



app.post('/signin' , async(req,res)=>{
       const email = req.body.email;
       const password = req.body.password;

//   //manual checks 
//   if((typeof email)!= "string" || !email.includes('@') || password.length<3 ){
//           res.status(403).json({
//                error : "Invalid format"
//           })
//      return;
//   }

//VALIDATION USING ZOD

 //writing format(schema ) for req.body to follow for succesfull vlidation

 const requestBody = z.object({
                          email : z.string().max(100).min(3).email() ,
                          password : z.string()
                                      .min(8 ,"Password too short")
                                      .max(20 ,{ message:"password length must be less than 20" })
                             .refine(function(val){
                                 return /[A-Z]+/.test(val);      
                             } ,{ message:"password must contain uppercase letters"})
                             .refine((val)=>{
                                  return /[a-z]+/.test(val);    //can be replaced by .regex direvtly
                             })
                             .refine((val)=>{
                                  return /[0-9]+/.test(val);
                             })
                             .regex(/[^A-Za-z0-9]+/ , "Password must contain atleast one special char") 
                             ,
                         //     name:z.string().min(3).max(100)   
           })
    
           const parsedMessage = await requestBody.safeParse(req.body);

       //console.log(parsedMessage);
        if(!parsedMessage.success){
               res.status(403).json({
                     message:parsedMessage.error
               })           
          return; 
        } 

        const response =await UserModel.findOne({
                       email:email
        });
        if(!response){
             res.status(403).json({
                 message:"User not found"
             })
             return
        }
        console.log(response);

        const passwordMatched = await bcrypt.compare(password , response.password ) ;
        console.log(passwordMatched);
         
  
       if(passwordMatched){
           const token = jwt.sign({
                            // id : user._id //users are identified uniquely by their ids
                              // id:response._id.toString()
                              id: response._id
                             //user._id is an object id and hence needs to be converted to string ,howver jwt internally takes only string to sign hence it coverts this ObjectId to string hence .toString() is not really need
                            } , JWT_SECRET) ;

             res.json({
                   token
                 })
       }

       else {
          //403 - not authorized
           res.status(403).json({
                 message : "Incorrect credential"
           })
       }




})


function auth(req, res , next){
      const token = req.headers.authorization ;
      
      

      try {
            let userId = jwt.verify(token ,JWT_SECRET);
             req.userId = userId.id ;
             next();
             console.log("hello");
      }
      catch(exec){
            res.status(403).json({
              message  : "InValid sign-in" 
              })  

          }
}




//only after user is authenticated(logged in)
//to create a todo in database
app.post('/todo' ,auth , async(req,res)=>{
      
        const title = req.body.title;
        const done = false;
        const userId = req.userId;
       console.log(userId);

        await TodoModel.create({
               title ,
               done ,
               userId 
        })
         
        res.json({message:"todo added"});
})


//to get back all the todos
app.get('/todos' , auth , async(req,res)=>{
         const userId = req.userId ;
      const userData =    await TodoModel.find({
                 userId
         })

         if(userData){
              res.json({
                   userData
              })
         }
         else {
              
              res.status(404).json({
                  message: "Not found"
              })
         }
       
})

app.listen(3000);

