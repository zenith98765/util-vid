document.getElementById("mp4").addEventListener("click", calculate);
document.getElementById("ts").addEventListener("click", calculate);
document.getElementById("copy").addEventListener("click", copy);
document.getElementById("oname").addEventListener("input", namecopy);

let oname_val = document.getElementById("oname");
let nname_val = document.getElementById("nname");

let oname_mem = "";
let nname_mem = "";
let counter = 1;

function namecopy (){
    

    if(oname_mem == ""){
        if(counter==1) {
            nname_val.value = oname_val.value + `-${counter}`;
        }
    }

    else if(oname_mem !== oname_val.value){
        counter = 1;
        nname_val.value = oname_val.value + `-${counter}`;
    }
    
}

function calculate(event) {

    let shr = document.getElementById("shour").value;
    let smin = document.getElementById("smin").value;
    let ssec = document.getElementById("ssec").value;

    let ehr = document.getElementById("ehour").value;
    let emin = document.getElementById("emin").value;
    let esec = document.getElementById("esec").value;
    let oname = document.getElementById("oname").value;
    let nname = document.getElementById("nname").value;
    let com = document.getElementById("cmd");

    let Stotalsec = (shr*60*60) +  (smin*60) + (ssec*1);
    let Etotalsec = (ehr*60*60) +  (emin*60) + (esec*1);

    let Totalsec = Etotalsec - Stotalsec;

    let Sec = Totalsec%60 ;
    if(Sec<10){
        Sec = Sec.toString().padStart(2, '0');
    }
    let Min = Math.trunc((Totalsec/60)%60) ;
    if(Min<10){
        Min = Min.toString().padStart(2, '0');
    }
    let Hr = Math.trunc(((Totalsec/60))/60) ;
    if(Hr<10){
        Hr = Hr.toString().padStart(2, '0');
    }

    if(shr<10){
        shr = shr.toString().padStart(2, '0');
    }
    if(smin<10){
        smin = smin.toString().padStart(2, '0');
    }
    if(ssec<10){
        ssec = ssec.toString().padStart(2, '0');
    }            

    if(counter>1) {
        nname_val.value = oname_val.value + `-${counter}`;
        nname = document.getElementById("nname").value;
        
        oname_mem = oname_val.value;
    }
    //console.log(Totalsec);
    //console.log(`HOUR --> ${Hr} -- MINS --> ${Min} -- SECS --> ${Sec}`);

    
    if(this.id=="mp4"){
        com.innerHTML = `ffmpeg -i ${oname}.mp4 -ss ${shr}:${smin}:${ssec} -t ${Hr}:${Min}:${Sec} -vcodec copy -acodec copy -y ${nname}.mp4`
    }

    else if(this.id=="ts"){
        com.innerHTML = `ffmpeg -i ${oname}.ts -ss ${shr}:${smin}:${ssec} -t ${Hr}:${Min}:${Sec} -vcodec copy -acodec copy -y ${nname}.ts`
    }

    //oname_mem = oname.val.value;
    //nname_mem = oname.val.value;
    counter++;
    console.log(counter);

    
}


function copy() {

    let cop = document.getElementById("cmd");
    navigator.clipboard.writeText(cop.innerHTML)
}

