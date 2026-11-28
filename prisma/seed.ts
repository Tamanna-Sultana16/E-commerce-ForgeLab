import "dotenv/config";
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
async function main(){
 const vendor=await db.vendor.findFirst({where:{contactEmail:"hello@forgelab.example"}}) ?? await db.vendor.create({data:{name:"ForgeLab Studio",description:"A multidisciplinary engineering studio for ambitious prototypes.",contactEmail:"hello@forgelab.example",status:"ACTIVE"}});
 const data=[
  {title:"Autonomous Rover Platform",slug:"autonomous-rover-platform",description:"A rugged, sensor-led rover platform designed for research, inspection, and autonomous navigation.",category:"Robotics",projectType:"Robotics prototype",image:"/images/robotics-rover.webp",price:42000,estimatedDelivery:28},
  {title:"Intelligent Line-Following Robot",slug:"intelligent-line-following-robot",description:"A compact mobile robot with distance sensing, motor control, and a modular embedded design.",category:"Robotics",projectType:"Embedded robotics",image:"/images/robotics-car.webp",price:28500,estimatedDelivery:21},
  {title:"Connected Sensor Gateway",slug:"connected-sensor-gateway",description:"An edge-ready IoT gateway for collecting sensor data and forwarding clear, reliable insights.",category:"IoT",projectType:"IoT / embedded system",image:"/images/robotics-rover.webp",price:36000,estimatedDelivery:24},
  {title:"Computer Vision Inspection System",slug:"computer-vision-inspection-system",description:"A practical machine vision system for spotting defects and streamlining visual inspections.",category:"Machine Learning",projectType:"Applied computer vision",image:"/images/robotics-car.webp",price:55000,estimatedDelivery:35}
 ];
 for(const product of data) await db.product.upsert({where:{slug:product.slug},update:{},create:{...product,vendorId:vendor.id}});
 console.log(`Seeded vendor and ${data.length} sample projects.`);
}
main().catch(e=>{console.error(e);process.exit(1)}).finally(()=>db.$disconnect());
