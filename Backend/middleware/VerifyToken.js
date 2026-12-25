const jwt = require("jsonwebtoken");

const VerifyToken =(req,res,next)=>{
    try {

        const token = req.headers.token
        // console.log(token)
        if(!token){
            return res.status(401).json({message:"Invalid Authentication",success:false})
        }
        const decoded = jwt.verify(token, process.env.SECRET_KEY);
        // Tokens issued before expiry was added have no exp: reject them too
        if(!decoded.exp){
            return res.status(401).json({message:"Invalid Authentication",success:false})
        }
        // console.log(decoded)
        req.token = decoded
        next();
        
    } catch (error) {
        // console.log(error)
        if(error instanceof jwt.JsonWebTokenError){
            return res.status(401).json({message:"Session expired. Please log in again.",success:false})
        }
        return res.status(500).json({message:"Internal Server Error",success:false})
    }
}

module.exports = VerifyToken