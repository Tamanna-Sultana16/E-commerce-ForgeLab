import "dotenv/config";
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile,unlink } from "node:fs/promises";
import argon2 from "argon2";
import { PrismaClient } from "@prisma/client";

const db=new PrismaClient();
const base=process.env.TEST_BASE_URL||"http://localhost:3000";
const tag=randomBytes(5).toString("hex");
const clientA=`client-a-${tag}@example.test`,clientB=`client-b-${tag}@example.test`,adminEmail=`admin-${tag}@example.test`;
const adminPassword="secure-admin-integration-password";
let cookies={clientA:"",clientB:"",admin:"",engineer:""};
let orderNumber="",vendorId="",productId="",engineerId="";
let uploadedImage="";const uploadedImages=[];let uploadedProfile="";let uploadedPortfolio="";
const post=(path,body,cookie="",headers={})=>fetch(`${base}${path}`,{method:"POST",headers:{"content-type":"application/json",...(cookie?{cookie}:{}),...headers},body:JSON.stringify(body)});
const get=(path,cookie="")=>fetch(`${base}${path}`,{headers:cookie?{cookie}:{}});
const cookie=(response)=>response.headers.get("set-cookie")?.split(";")[0]||"";

test("registration, authorization, vendor catalog, assignment, messaging, rate limits",async()=>{
  try{
    await db.user.create({data:{fullName:"Integration Admin",email:adminEmail,passwordHash:await argon2.hash(adminPassword,{type:argon2.argon2id}),role:"ADMIN",emailVerified:true}});
    const product=await db.product.findFirst({where:{isActive:true}});assert.ok(product,"Seed at least one public project first.");

    const registerA=await post("/api/auth/register",{fullName:"Client A",email:clientA,password:"secure-integration-password",role:"ADMIN"});
    assert.equal(registerA.status,201);assert.equal((await registerA.json()).user.role,"CLIENT");cookies.clientA=cookie(registerA);assert.ok(cookies.clientA);
    const registerB=await post("/api/auth/register",{fullName:"Client B",email:clientB,password:"another-integration-password"});
    assert.equal(registerB.status,201);cookies.clientB=cookie(registerB);

    const bad=await post("/api/auth/login",{email:clientA,password:"wrong-password"});assert.equal(bad.status,401);assert.equal((await bad.json()).error,"Email or password is incorrect.");
    const injection=await post("/api/auth/login",{email:"' OR 1=1 --",password:"anything"});assert.equal(injection.status,400);
    const injection2=await post("/api/auth/login",{email:"admin' --",password:"anything"});assert.equal(injection2.status,400);
    const good=await post("/api/auth/login",{email:clientA,password:"secure-integration-password"});assert.equal(good.status,200);cookies.clientA=cookie(good);
    const adminLogin=await post("/api/auth/login",{email:adminEmail,password:adminPassword});assert.equal(adminLogin.status,200);cookies.admin=cookie(adminLogin);

    const imageBytes=await readFile(new URL("../public/images/robotics-rover.webp",import.meta.url));
    const uploadForm=new FormData();uploadForm.set("image",new Blob([imageBytes],{type:"image/webp"}),"robotics-rover.webp");
    const uploadResponse=await fetch(`${base}/api/uploads/products`,{method:"POST",headers:{cookie:cookies.admin},body:uploadForm});assert.equal(uploadResponse.status,201);uploadedImage=(await uploadResponse.json()).image;assert.match(uploadedImage,/^\/uploads\/products\/[a-f0-9-]+\.webp$/);
    uploadedImages.push(uploadedImage);
    const publicImage=await fetch(`${base}${uploadedImage}`);assert.equal(publicImage.status,200);assert.match(publicImage.headers.get("content-type")||"",/image\/webp/);
    const adminPicture=await fetch(`${base}/api/profile/image`,{method:"POST",headers:{cookie:cookies.admin},body:(()=>{const f=new FormData();f.set("image",new Blob([imageBytes],{type:"image/webp"}),"admin.webp");return f;})()});assert.equal(adminPicture.status,201);uploadedImages.push((await adminPicture.json()).profileImage);

    const profileForm=new FormData();profileForm.set("image",new Blob([imageBytes],{type:"image/webp"}),"profile.webp");
    const profileUpload=await fetch(`${base}/api/profile/image`,{method:"POST",headers:{cookie:cookies.clientA},body:profileForm});assert.equal(profileUpload.status,201);uploadedProfile=(await profileUpload.json()).profileImage;uploadedImages.push(uploadedProfile);assert.equal((await db.user.findUnique({where:{email:clientA}})).profileImage,uploadedProfile);
    assert.equal((await fetch(`${base}${uploadedProfile}`)).status,200);
    assert.equal((await fetch(`${base}/client`,{headers:{cookie:cookies.clientA}})).status,200);
    assert.equal((await fetch(`${base}/api/profile/image`,{method:"DELETE",headers:{cookie:cookies.clientA}})).status,200);assert.equal((await db.user.findUnique({where:{email:clientA}})).profileImage,null);
    assert.equal((await fetch(`${base}/api/uploads/products`,{method:"POST",headers:{cookie:cookies.clientA},body:uploadForm})).status,403);

    const vendorForm=new FormData();vendorForm.set("image",new Blob([imageBytes],{type:"image/webp"}),"vendor-logo.webp");const vendorUpload=await fetch(`${base}/api/uploads/vendors`,{method:"POST",headers:{cookie:cookies.admin},body:vendorForm});assert.equal(vendorUpload.status,201);const vendorLogo=(await vendorUpload.json()).image;uploadedImages.push(vendorLogo);

    const vendorRes=await post("/api/admin/vendors",{name:`Vendor ${tag}`,contactEmail:`vendor-${tag}@example.test`,description:"Integration testing vendor for robotics projects.",status:"ACTIVE",logo:vendorLogo},cookies.admin);
    assert.equal(vendorRes.status,201);vendorId=(await vendorRes.json()).vendor.id;assert.equal((await db.vendor.findUnique({where:{id:vendorId}})).logo,vendorLogo);
    const productRes=await post("/api/admin/products",{title:`Test rover ${tag}`,slug:`test-rover-${tag}`,description:"A properly scoped integration test robotics project.",category:"Robotics",projectType:"Prototype",image:uploadedImage,gallery:[uploadedImage],price:12345,estimatedDelivery:14,vendorId},cookies.admin);
    assert.equal(productRes.status,201);productId=(await productRes.json()).product.id;assert.equal((await db.productImage.count({where:{productId}})),1);
    assert.equal((await fetch(`${base}/projects/test-rover-${tag}`)).status,200);
    const engineerRes=await post("/api/admin/engineers",{fullName:`Engineer ${tag}`,email:`engineer-${tag}@example.test`,password:"secure-engineer-test-password",designation:"Robotics Engineer",specialization:"Robotics",skills:"Python, CAD",experience:3},cookies.admin);
    assert.equal(engineerRes.status,201);engineerId=(await engineerRes.json()).id;
    const engineerLogin=await post("/api/auth/login",{email:`engineer-${tag}@example.test`,password:"secure-engineer-test-password"});assert.equal(engineerLogin.status,200);cookies.engineer=cookie(engineerLogin);
    const engineerPictureForm=new FormData();engineerPictureForm.set("image",new Blob([imageBytes],{type:"image/webp"}),"engineer.webp");const engineerPicture=await fetch(`${base}/api/profile/image`,{method:"POST",headers:{cookie:cookies.engineer},body:engineerPictureForm});assert.equal(engineerPicture.status,201);uploadedImages.push((await engineerPicture.json()).profileImage);
    const portfolioForm=new FormData();portfolioForm.set("image",new Blob([imageBytes],{type:"image/webp"}),"portfolio.webp");portfolioForm.set("caption","Integration project photo");
    const portfolioUpload=await fetch(`${base}/api/profile/portfolio-images`,{method:"POST",headers:{cookie:cookies.engineer},body:portfolioForm});assert.equal(portfolioUpload.status,201);uploadedPortfolio=(await portfolioUpload.json()).image.url;uploadedImages.push(uploadedPortfolio);assert.equal((await fetch(`${base}${uploadedPortfolio}`)).status,200);
    assert.equal((await fetch(`${base}/engineer`,{headers:{cookie:cookies.engineer}})).status,200);
    const portfolioList=await get("/api/profile",cookies.engineer);assert.equal(portfolioList.status,200);assert.equal((await portfolioList.json()).profile.engineerProfile.portfolioImages.length,1);
    assert.equal((await fetch(`${base}/api/profile/portfolio-images`,{method:"DELETE",headers:{"content-type":"application/json",cookie:cookies.engineer},body:JSON.stringify({id:(await db.engineerPortfolioImage.findFirst({where:{url:uploadedPortfolio}})).id})})).status,200);

    const request=await post("/api/orders",{productId,requirements:"Build the rover prototype with sensor and motor integration."},cookies.clientA);
    assert.equal(request.status,201);orderNumber=(await request.json()).orderNumber;
    const assigned=await post("/api/admin/assign",{orderId:(await db.order.findUnique({where:{orderNumber}})).id,engineerId},cookies.admin);assert.equal(assigned.status,200);
    const own=await get("/api/orders",cookies.clientA);assert.equal(own.status,200);const ownOrders=(await own.json()).orders;assert.ok(ownOrders.some(o=>o.orderNumber===orderNumber));
    const other=await get("/api/orders",cookies.clientB);assert.equal(other.status,200);assert.ok(!(await other.json()).orders.some(o=>o.orderNumber===orderNumber));
    const engineerOrders=await get("/api/orders",cookies.engineer);assert.equal(engineerOrders.status,200);const engineerData=await engineerOrders.json();const project=engineerData.orders.find(o=>o.orderNumber===orderNumber)?.project;assert.ok(project);
    assert.equal((await get("/api/admin/stats",cookies.clientA)).status,403);
    assert.equal((await post("/api/admin/assign",{orderId:"nope",engineerId},cookies.clientA)).status,403);
    assert.equal((await get(`/api/projects/${project.id}/messages`,cookies.clientB)).status,403);
    const progress=await fetch(`${base}/api/projects/${project.id}/status`,{method:"PATCH",headers:{"content-type":"application/json",cookie:cookies.engineer},body:JSON.stringify({status:"IN_PROGRESS",progress:35})});assert.equal(progress.status,200);
    const message=await post(`/api/projects/${project.id}/messages`,{content:"The first prototype milestone is underway."},cookies.engineer);assert.equal(message.status,201);
    const conversation=await get(`/api/projects/${project.id}/messages`,cookies.clientA);assert.equal(conversation.status,200);assert.equal((await conversation.json()).messages.length,1);
    assert.equal((await get("/api/admin/stats",cookies.admin)).status,200);
    assert.equal((await get("/api/orders")).status,401);

    const forwardedIp=`198.51.100.${parseInt(tag.slice(0,2),16)||9}`;
    for(let i=0;i<5;i++){const r=await post("/api/auth/login",{email:`missing-${i}-${tag}@example.test`,password:"bad"},"",{"x-forwarded-for":forwardedIp});assert.equal(r.status,401);}
    const limited=await post("/api/auth/login",{email:`other-${tag}@example.test`,password:"bad"},"",{"x-forwarded-for":forwardedIp});assert.equal(limited.status,429);

    const disabled=await fetch(`${base}/api/admin/users/${engineerId}`,{method:"PATCH",headers:{"content-type":"application/json",cookie:cookies.admin},body:JSON.stringify({isActive:false})});assert.equal(disabled.status,200);
    assert.equal((await get("/api/orders",cookies.engineer)).status,401);
  }finally{
    for(const image of uploadedImages)if(image.startsWith("/uploads/"))await unlink(new URL(`../public${image}`,import.meta.url)).catch(()=>{});
    if(orderNumber)await db.order.deleteMany({where:{orderNumber}});
    if(productId)await db.product.deleteMany({where:{id:productId}});
    if(vendorId)await db.vendor.deleteMany({where:{id:vendorId}});
    await db.user.deleteMany({where:{email:{in:[clientA,clientB,adminEmail,`engineer-${tag}@example.test`]}}});
    await db.$disconnect();
  }
});
