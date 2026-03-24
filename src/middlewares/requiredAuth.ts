import jwt from 'jsonwebtoken'
import { JWT_SECRETE } from '../../config';
import User from '../models/User';

const requiredAuth = async (req: any, res: any, next: any) => {
  try {
    if (req.headers.authorization) {
      let token = req.headers.authorization;
      token = token.split(" ")[1];
      if (!token) {
        return res
          .status(401)
          .json({ msg: "No token, authentication denied." });
      }
      jwt.verify(token, JWT_SECRETE, (error:any, decoded: any) => {
        if (error) {
            console.log(error);
          return res.status(401).json({ msg: "Token is not valid." });
        }
        User.findById(decoded._id)
          .then((user) => {
            req.user = user;
            next();
          })
          .catch(() => {
            return res.status(401).json({ msg: "User token is not valid." });
          });
      });
    }
  } catch (error) {
    console.error("Something wrong with auth middleware.", error);
  }
};
export default requiredAuth