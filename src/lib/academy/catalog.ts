import { l } from "@/lib/labs/localized";
import type {Subject} from "@/lib/domain/catalog";
import type {Locale} from "@/lib/i18n/config";
export const images = [
"1455390582262-044cdead277a","1460925895917-afdab827c52f","1516321318423-f06f85e504b3","1552664730-d307ca884978","1497366754035-f200968a6e72"
].map(name=>"/academy/"+name+".jpg");
const samples:[string,Subject,string,string,string,string,number,number,number,number][]=[
["english","english","Conversational English","სასაუბრო ინგლისური","Plan a trip|Ask for directions|Record a travel diary","მოგზაურობის დაგეგმვა|გზის კითხვა|ხმოვანი დღიურის შექმნა",8,180,0,0],
["business","english","Business English","საქმიანი ინგლისური","Write a brief|Negotiate deadlines|Lead a meeting","დავალების აღწერა|ვადებზე შეთანხმება|შეხვედრის წარმართვა",6,210,1,3],
["ielts","english","IELTS preparation","IELTS გამოცდისთვის მომზადება","Compare graphs|Build an argument|Review a timed essay","გრაფიკების შედარება|არგუმენტის აგება|დროში შეზღუდული ესეს შეფასება",10,320,2,0],
["accounts","economics","Accounting","ბუღალტერია","Classify expenses|Reconcile a ledger|Prepare a balance sheet","ხარჯების დაჯგუფება|ჩანაწერების შეჯერება|ბალანსის მომზადება",8,260,0,1],
["hr","career","Human resources","ადამიანური რესურსების მართვა","Map responsibilities|Design an interview|Create an onboarding guide","მოვალეობების აღწერა|გასაუბრების დაგეგმვა|ახალი თანამშრომლის გზამკვლევის შედგენა",5,190,1,3],
["pm","computer_science","IT project management","IT პროექტების მართვა","Define scope|Estimate tasks|Plan a release","მიზნების განსაზღვრა|ამოცანების შეფასება|პროგრამის გამოშვების დაგეგმვა",6,280,1,4],
["office","computer_science","Microsoft Office","Microsoft Office","Format a report|Calculate totals|Present a budget","ანგარიშის გაფორმება|ჯამების გამოთვლა|ბიუჯეტის წარდგენა",4,120,0,1],
["ai","research","Applied AI","ხელოვნური ინტელექტი პრაქტიკაში","Compare models|Check sources|Document a controlled experiment","მოდელების შედარება|წყაროების შემოწმება|ექსპერიმენტის აღწერა",5,210,1,2],
["web","computer_science","Web development","ვებგვერდების შექმნა","Structure HTML|Adapt CSS for mobile|Test an accessible portfolio","HTML სტრუქტურა|CSS მობილური ეკრანისთვის|პორტფოლიოს ხელმისაწვდომობის შემოწმება",10,340,0,2],
["design","arts","Graphic design","გრაფიკული დიზაინი","Set type|Develop a colour palette|Design a poster","შრიფტის შერჩევა|ფერების შეხამება|პლაკატის შექმნა",6,200,0,0],
["marketing","entrepreneurship","Digital marketing","ციფრული მარკეტინგი","Identify an audience|Compare channels|Measure campaign results","აუდიტორიის განსაზღვრა|არხების შედარება|კამპანიის შედეგების გაზომვა",6,230,1,1],
["startup","entrepreneurship","Entrepreneurship","მეწარმეობა","Interview users|Prototype a service|Pitch a business plan","მომხმარებელთან საუბარი|მომსახურების გამოცდა|ბიზნესგეგმის წარდგენა",8,240,0,4],
["speech","critical_thinking","Public speaking","საჯარო გამოსვლა","Find a story|Practise pacing|Deliver a short talk","ამბის შერჩევა|ტემპის ვარჯიში|მოკლე გამოსვლა",4,140,0,3],
["career","career","Career development","კარიერის დაგეგმვა","Map skills|Select work samples|Rehearse an interview","უნარების შეფასება|ნამუშევრების შერჩევა|გასაუბრებისთვის მომზადება",4,110,0,4]
];
export const packages=[
{id:"Essential",gel:99,features:l("Selected resources, recordings and practice sets","შერჩეული მასალები, ჩანაწერები და სავარჯიშოები")},
{id:"Professional",gel:219,features:l("More courses, assignments, learning assistant and progress reports","მეტი კურსი, დავალებები, სასწავლო ასისტენტი და პროგრესის ანგარიშები")},
{id:"Advanced",gel:399,features:l("Advanced materials, mentor feedback and portfolio coaching","გაღრმავებული მასალები, მენტორის კომენტარები და პორტფოლიოზე მუშაობა")}
];
export function examples(locale:Locale){
 return samples.map(([id,subject,en,ka,a,b,weeks,gel,level,image],i)=>({
 id,subject,title:l(en,ka)[locale],steps:l(a,b)[locale].split("|"),weeks,gel,level,image,format:i%2,time:i%2?2:i%3===0?1:0,goal:i%3,career:image===1||image===4?1:image===2?2:0
 }))
}
