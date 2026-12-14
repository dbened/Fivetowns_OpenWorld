
const OPENDATA_JASON = 'json/opengeodata_datensaetze.json';
const getDataUrl = 'https://geoservices.bayern.de/services/poly2metalink/';
//const baUrl = 'https://geotest.bvv.bayern.de/ba-frontend-v4';
//const baUrl = 'https://atlas.test.bayern.de/';
const baUrl = 'https://atlas.bayern.de/';

const PRODUKT_NAME = getURLParameterText('pn');
const ACTIVE_PART = getURLParameterText('active');

const DOWNLOAD_KEY = 'DOWNLOAD';
const MASSENDOWNLOAD_KEY = 'MASSENDOWNLOAD';
const SERVICE_KEY = 'SERVICE';

const datasetKeys= [];
let intervalId;

// RegEx: http://stackoverflow.com/a/1404100/451634
function getURLParameterText(name) {
    var value = decodeURIComponent((RegExp(name + '=' + '(.+?)(&|$)').exec(location.search) || [, ""])[1]);
    return (value !== 'null') ? value : false;
}

async function fetchAndAppendData(term) {
    const data = await fetchDataByTerm(term);
    if (data){
    const datasetByProdukt = getRecordsByProdukt(data.datensaetze);

    const recordsHtml = createRecords(datasetByProdukt[term]);

    const wrapper = document.getElementById('wrapper');
    wrapper.innerHTML = "";
    wrapper.append(recordsHtml);

    //set dataset info    
    datasetKeys.map(data => getDataset(data));
    }
    else {
        const wrapper = document.getElementById('wrapper');
        wrapper.innerHTML = "";
        const divContainerE = document.createElement('div');
        divContainerE.classList.add('col-12');
        divContainerE.classList.add('flex-column');
        divContainerE.classList.add('mt-3');
        divContainerE.classList.add('mb-3');
        divContainerE.classList.add('gdo-shadow');
        const h1E = document.createElement('h3');
        h1E.textContent = "Aktuell steht das Angebot leider nicht zur Verfügung.";
        h1E.classList.add('pb-1');
        h1E.classList.add('text-danger');
        h1E.classList.add('fw-light');
        divContainerE.append(h1E);
        const hrE = document.createElement('hr');
        divContainerE.append(hrE);
        const p2E = document.createElement('p');
        p2E.textContent = "Bitte entschuldigen Sie die Unannehmlichkeiten.";
        divContainerE.append(p2E);
        const p3E = document.createElement('p');
        p3E.textContent = "Das Angebot steht in Kürze wieder für Sie bereit.";
        divContainerE.append(p3E);
        wrapper.append(divContainerE);
    }
}

async function fetchDataByTerm(term) {
    const response = await fetch(OPENDATA_JASON);
    if (response){
        if (response.status == 200){
            const data = await response.json();
            return data;
        }
        else {
            return null;
        }
    }
    else {
            return null;
    }
}

async function getDataset(data) {
    await fetch(getDataUrl +"datasets/"+data)
    .then((response) => response.json())
            .then((json) => {                                           
                const maxPoints = document.getElementById(data+'MAX_POINTS_PER_GEOM');
                maxPoints.textContent =json.maxPointsPerGeom;

                const areaLimit = document.getElementById(data+'AREA_LIMIT_QKM');
                areaLimit.textContent =json.areaLimitQkm+" km²";

                const maxTiles = document.getElementById(data+'MAX_TILES_TO_ZIP');
                maxTiles.textContent =json.maxTilesToZip;  

                const type = document.getElementById(data+'TYPE');
              
                if(json.type === "wms"){
                    type.textContent ='Hinweis: Daten werden dynamisch erzeugt, bitte beachten Sie ggfalls längere Downloadzeiten';  

                }
            });
}

function createRecords(records) {

    const divContainer = document.createElement('div');
    divContainer.classList.add('mainContentBox');

    const row1 = document.createElement('div');
    row1.classList.add('row');

    divContainer.append(row1);

    const imgDivContainer = document.createElement('div');
    imgDivContainer.classList.add('col-12');
    imgDivContainer.classList.add('col-md-4');

    const img = document.createElement('img');
    img.classList.add('img-fluid');
    img.setAttribute('src', records[0].produkt_vorschau);
    img.setAttribute('alt', records[0].produkt_titel);
    imgDivContainer.append(img);
    row1.append(imgDivContainer);

    const header1 = document.createElement('div');
    header1.classList.add('col-12');
    header1.classList.add('col-md-8');
    const h1 = document.createElement('h1');
    h1.textContent = records[0].produkt_titel;

    const headtitle = document.getElementById('headtitle');
    headtitle.innerHTML = 'OpenData – '+records[0].produkt_titel;

    row1.append(header1);
    header1.append(h1);

    const description = document.createElement('div');
    description.textContent = records[0].produkt_beschreibung;
    header1.append(description);

    const accordion = document.createElement('div');
    accordion.setAttribute('id', 'accordion');
    accordion.classList.add('accordion');
    accordion.classList.add('accordion-flush');
    row1.append(accordion);


    const recordsByTransferType = getRecordsByTransfertype(records);


    if (DOWNLOAD_KEY in recordsByTransferType) {

        const accordionitem = document.createElement('div');
        accordionitem.classList.add('accordion-item');
        accordion.append(accordionitem);

        const sectionDownloadHeader = document.createElement('h2');
        sectionDownloadHeader.classList.add('accordion-header');
        accordionitem.append(sectionDownloadHeader);

        const accordionButton = document.createElement('button');
        accordionButton.textContent = 'Download';
        accordionButton.classList.add('accordion-button');
        accordionButton.setAttribute('data-bs-toggle', 'collapse');
        accordionButton.setAttribute('data-bs-target', '#' + DOWNLOAD_KEY);
        accordionButton.setAttribute('onClick', 'reloadIframe(\'DOWNLOAD\')');
        sectionDownloadHeader.append(accordionButton);

        const iconDownload = document.createElement('span');
        iconDownload.classList.add('material-icons');
        iconDownload.classList.add('icon-small');
        iconDownload.setAttribute('aria-hidden', 'true');
        iconDownload.textContent = 'download';
        accordionButton.append(iconDownload);


        const sectionDownload = document.createElement('section');
        sectionDownload.classList.add('accordion-collapse');
        sectionDownload.classList.add('collapse');
        sectionDownload.setAttribute('id', DOWNLOAD_KEY);
        sectionDownload.setAttribute('data-bs-parent', 'accordion');
        accordionitem.append(sectionDownload);
        if (ACTIVE_PART === DOWNLOAD_KEY || ACTIVE_PART === '') {
            sectionDownload.classList.add('show');
        } else {
            accordionButton.classList.add('collapsed');
        }


        const accordionBody0 = document.createElement('div');
        accordionBody0.classList.add('accordion-body');
        sectionDownload.append(accordionBody0);

        //TABS 
        const tabs0 = document.createElement('div');
        tabs0.setAttribute('role', 'tablist');
        tabs0.classList.add('nav');
        tabs0.classList.add('nav-tabs');
        accordionBody0.append(tabs0);

        const tabsItem00 = document.createElement('div');
        tabsItem00.setAttribute('role', 'presentation');
        tabsItem00.classList.add('nav-item');
        tabs0.append(tabsItem00);

        const tabslink00 = document.createElement('button');
        tabslink00.setAttribute('data-bs-toggle', 'tab');
        tabslink00.setAttribute('data-bs-target', '#tabsPanel00');
        tabslink00.setAttribute('type', 'button');
        tabslink00.classList.add('nav-link');
        tabslink00.textContent = 'Polygonale Auswahl)';
        tabsItem00.append(tabslink00);

        const tabsItem01 = document.createElement('div');
        tabsItem01.setAttribute('role', 'presentation');
        tabsItem01.classList.add('nav-item');
        tabs0.append(tabsItem01);

        const tabslink01 = document.createElement('button');
        tabslink01.setAttribute('data-bs-toggle', 'tab');
        tabslink01.setAttribute('data-bs-target', '#tabsPanel01');
        tabslink01.setAttribute('type', 'button');
        tabslink01.classList.add('nav-link');
        tabslink01.textContent = 'Einzeldatensätze';
        // tabslink01.classList.add('fw-bold');
        tabslink01.setAttribute('onClick', 'reloadIframe(\'tabsPanel01\')');
        tabsItem01.append(tabslink01);

        const tabsItem02 = document.createElement('div');
        tabsItem02.setAttribute('role', 'presentation');
        tabsItem02.classList.add('nav-item');
        tabs0.append(tabsItem02);

        const tabslink02 = document.createElement('button');
        tabslink02.setAttribute('data-bs-toggle', 'tab');
        tabslink02.setAttribute('data-bs-target', '#tabsPanel02');
        tabslink02.setAttribute('type', 'button');
        tabslink02.classList.add('nav-link');
        tabslink02.textContent = 'Komplettdatensatz Bayern';
        tabsItem02.append(tabslink02);

        const tabsContent0 = document.createElement('div');
        tabsContent0.classList.add('tab-content');
        tabs0.append(tabsContent0);

        const tabsPanel00 = document.createElement('div');
        tabsPanel00.setAttribute('id', 'tabsPanel00');
        tabsPanel00.setAttribute('role', 'tabpanel');
        tabsPanel00.classList.add('tab-pane');
        tabsPanel00.classList.add('fade');
        tabsContent0.append(tabsPanel00);

        const tabsPanel01 = document.createElement('div');
        tabsPanel01.setAttribute('id', 'tabsPanel01');
        tabsPanel01.setAttribute('role', 'tabpanel');
        tabsPanel01.classList.add('tab-pane');
        tabsPanel01.classList.add('fade');
        tabsContent0.append(tabsPanel01);

        const tabsPanel02 = document.createElement('div');
        tabsPanel02.setAttribute('id', 'tabsPanel02');
        tabsPanel02.setAttribute('role', 'tabpanel');
        tabsPanel02.classList.add('tab-pane');
        tabsPanel02.classList.add('fade');
        tabsContent0.append(tabsPanel02);

        //for view or hide Tab Buttons
        let hasDigi0 = false;
        let hasAuswahl0 = false;
        let hasKomplett0 = false;

        recordsByTransferType[DOWNLOAD_KEY].forEach((record, index) => {
            //0 fuer Download
            index = '0'+index;

            const row = document.createElement('row');

            row.classList.add('row');

            const header = document.createElement('header');

            const h1 = document.createElement('h3');
            h1.textContent = record.abgabe_titel;

            row.append(header);
            header.append(h1);

            const beschreibungDivContainer = document.createElement('div');
            beschreibungDivContainer.classList.add('col-12');

            const p = document.createElement('p');
            p.textContent = record.abgabe_beschreibung;

            row.append(beschreibungDivContainer);
            beschreibungDivContainer.append(p);


            //add to Digitalisieren
            if(record.abgabe_link.endsWith('service=polygon')){
                tabsPanel00.append(row);
                hasDigi0 = true;                
            }else{                               
                //add to Auswaehlen
                if (record.abgabe_link.endsWith('service=kml') ||  record.abgabe_link.endsWith('service=wms')){
                    tabsPanel01.append(row);
                    hasAuswahl0 = true;                                
                //add to Komplettdatensatz
                }else{
                    tabsPanel02.append(row);     
                    hasKomplett0 =true;               
                }
            }

            const left = document.createElement('div');
            left.classList.add('col-12');
            left.classList.add('col-md-4');
            row.append(left);

            const right = document.createElement('div');
            right.classList.add('col-12');
            right.classList.add('col-md-8');
            right.classList.add('right-content');
            row.append(right);

            // es soll auch KML-Abgabedateien geben ...
            if (record.abgabe_link.endsWith('service=kml')) {
                
                const abgabearray = record.abgabe_link.split("?");

                const iframeContainer = document.createElement('div');
                iframeContainer.classList.add('iframe-container-od');
                right.append(iframeContainer);


                const iframe = document.createElement('iframe');
                iframe.classList.add('open-data__iframe-od');
                iframe.setAttribute('src', 'https://atlas.bayern.de/embed.html?l=atkis,' + abgabearray[0] + '&t=ba');
                iframe.setAttribute('frameborder', 0);
                iframeContainer.append(iframe);

                const a = document.createElement('a');
                a.classList.add('btn');
                a.classList.add('btn-secondary');
                a.classList.add('d-block');
                a.classList.add('d-md-inline-block');
                a.classList.add('button-zum-bayernatlas');
                a.setAttribute('target', '_blank');		
                a.setAttribute('href', 'https://atlas.bayern.de/?l=atkis,' + abgabearray[0] + '&t=ba');
		        a.textContent = 'Gebiet im BayernAtlas auswählen';
                iframeContainer.append(a);

            } 
            else if (record.abgabe_link.endsWith('service=wms')) {

                const abgabearray = record.abgabe_link.split("?");
                const abgabearray2 = abgabearray[1].split("&");
                const titlearray = abgabearray2[0].split("=");
                const layersarray = abgabearray2[1].split("=");

                const iframeContainer = document.createElement('div');
                iframeContainer.classList.add('iframe-container-od');
                right.append(iframeContainer);

                const iframe = document.createElement('iframe');
                iframe.classList.add('open-data__iframe');
                iframe.setAttribute('src', 'https://atlas.bayern.de/embed.html?l=atkis,' + abgabearray[0] + '||' + layersarray[1] + '||' + titlearray[1] + '&t=ba');
                iframe.setAttribute('frameborder', 0);
                iframeContainer.append(iframe);
                
                const hinweiswms = document.createElement('div');
                hinweiswms.classList.add('mt-2');
                hinweiswms.textContent = "Für Auswahl bitte ins Kartenfenster zoomen, bis ein Auswahlgitter erscheint."
                right.append(hinweiswms);

                const a = document.createElement('a');
                a.classList.add('btn');
                a.classList.add('btn-secondary');
                a.classList.add('d-block');
                a.classList.add('d-md-inline-block');
                a.classList.add('button-zum-bayernatlas');
                a.setAttribute('target', '_blank');
                a.setAttribute('href', 'https://atlas.bayern.de/?l=atkis,' + abgabearray[0] + '||' + layersarray[1] + '||' + titlearray[1] + '&t=ba');
                a.textContent = 'Gebiet im BayernAtlas auswählen';
                iframeContainer.append(a);
                               
        } else if (record.abgabe_link.endsWith('service=polygon')) {     

            const bawc = document.createElement('bayern-atlas');               
                bawc.setAttribute('id', 'bayernatlas'+index);
                bawc.setAttribute('ec_draw_tool', 'polygon');                
                bawc.setAttribute('style', 'font-size:.9em;height:600px');
                right.append(bawc);

                //TODO überarbeiten, nur zum Testen    
                const abgabearray = record.abgabe_link.split("?");
                const metaproduktarray = abgabearray[1].split("&");   
                const metaproduktnamearray = metaproduktarray[0].split("=");    
                const metaproduktname = metaproduktnamearray[1];
                
                const divP = document.createElement('div');
                divP.classList.add('frameBorder');
                right.append(divP);

                //TODO ewkt 
                const formP = document.createElement('div');
                formP.setAttribute('method', 'post');
                formP.setAttribute('enctype', 'multipart/form-data');
                divP.append(formP);

                const p3P = document.createElement('label');
                p3P.classList.add('mt-2');
                p3P.setAttribute('for', 'hiddenInput'+index);
                p3P.textContent = 'Polygon zeichnen oder EWKT direkt einfügen ';
                formP.append(p3P);
                const a = document.createElement('a');
                a.setAttribute('target', '_blank');
                a.setAttribute('href', 'https://www.geodaten.bayern.de/odd/m/3/html/faq.html?#panelsStayOpenDienste-collapse20');
                a.textContent = '(EWKT-Format)';
                p3P.append(a);

                const inputContainer  = document.createElement('div');
                inputContainer.setAttribute('class', 'input-group mb-3');
                formP.append(inputContainer);


                const inputP1 = document.createElement('textarea');
                inputP1.setAttribute('type', 'text');
                inputP1.setAttribute('id', 'hiddenInput'+index);
                inputP1.setAttribute('name', 'fileBADigit');
                inputP1.setAttribute('value', '');
                inputP1.setAttribute('size', '50');
                inputP1.setAttribute('class', 'form-control hiddenInput');
                inputP1.classList.add('testp');
                inputP1.setAttribute('oninput', 'onTextAreaInput('+index+')');
                inputContainer.append(inputP1);

                const clearButton = document.createElement('button');
                clearButton.setAttribute('id', 'clearButton'+index);
                clearButton.setAttribute('class', 'btn btn-secondary clearButton');
                clearButton.setAttribute('aria-label', 'Eingabe löschen');
                clearButton.setAttribute('title', 'Eingabe löschen');
                clearButton.textContent = 'x';
                clearButton.setAttribute('onclick', 'clearInput('+index+',\'hiddenInput'+index+'\')');
                inputContainer.append(clearButton);

                const sendButton = document.createElement('button');
                sendButton.setAttribute('id', 'sendButton'+index);
                sendButton.setAttribute('class', 'btn btn-secondary clearButton');
                sendButton.textContent = 'ok';
                sendButton.setAttribute('onclick', 'getShortInfo('+index+',\'' + metaproduktname + '\')');
                inputContainer.append(sendButton);

                const textarea = document.createElement('div');
                textarea.setAttribute('id', 'shortInfoLabel'+index);
                textarea.setAttribute('class', 'alert alert-light mt-3 shortInfoLabel');
                textarea.setAttribute('role', 'alert');
                formP.append(textarea);

                const containerBB = document.createElement('div');
                containerBB.classList.add('container-dd');
                formP.append(containerBB);

                const inputP2 = document.createElement('button');
                inputP2.setAttribute('id', 'submit'+index);
                inputP2.setAttribute('type', 'button');
                inputP2.setAttribute('value', 'Metalink Download');
                inputP2.textContent ='Metalink Download';
                inputP2.classList.add('btn');
                inputP2.classList.add('btn-secondary');
                inputP2.classList.add('download-button-digi');
                inputP2.classList.add('d-none');
                inputP2.classList.add('submit');
                inputP2.setAttribute('onclick', 'getMetallink('+index+',\'' + metaproduktname + '\')');
                containerBB.append(inputP2);


                const buttonContainer = document.createElement('a');
                buttonContainer.setAttribute('id', 'buttonContainer'+index);
                containerBB.append(buttonContainer);

                const inputP3 = document.createElement('button');
                inputP3.setAttribute('id', 'zipDownloadButton'+index);
                inputP3.setAttribute('type', 'button');
                inputP3.textContent ='ZIP erzeugen';
                inputP3.classList.add('btn');
                inputP3.classList.add('btn-secondary');
                inputP3.classList.add('download-button-digi');
                inputP3.classList.add('d-none');
                inputP3.classList.add('zipDownloadButton');
                inputP3.setAttribute('onclick', 'getZiplink('+index+',\'' + metaproduktname + '\')');
                buttonContainer.append(inputP3);            
        }else {
                const divCode = document.createElement('div');
                divCode.classList.add('input-group');
                right.append(divCode);
                
                const code = document.createElement('code');
                code.textContent = record.abgabe_link;
                divCode.append(code);
            
                const a = document.createElement('a');
                a.classList.add('btn');
                a.classList.add('btn-secondary');
                a.classList.add('button-download');
                a.setAttribute('target', '_blank');
                a.setAttribute('href', record.abgabe_link);
                a.textContent = 'Datei herunterladen';
                divCode.append(a);
               
            }

            left.append(appendAttributeTalbe(record));
        });
        //setVisible
        if(!hasDigi0){
            tabsItem00.classList.add('hide');
        }else{
            tabslink00.classList.add('active');
            tabsPanel00.classList.add('show');
            tabsPanel00.classList.add('active');
        }
        if(!hasAuswahl0){
            tabsItem01.classList.add('hide');
        }else if (!hasDigi0){
            tabslink01.classList.add('active');
            tabsPanel01.classList.add('show');
            tabsPanel01.classList.add('active');
        }
        if(!hasKomplett0){
            tabsItem02.classList.add('hide');
        }else if (!hasDigi0 && !hasAuswahl0){
            tabslink02.classList.add('active');
            tabsPanel02.classList.add('show');
            tabsPanel02.classList.add('active');
        }

    }

    if (MASSENDOWNLOAD_KEY in recordsByTransferType) {

        const accordionitem1 = document.createElement('div');
        accordionitem1.classList.add('accordion-item');
        accordion.append(accordionitem1);

        const sectionDownloadHeader1 = document.createElement('h2');
        sectionDownloadHeader1.classList.add('accordion-header');
        accordionitem1.append(sectionDownloadHeader1);

        const accordionButton1 = document.createElement('button');
        accordionButton1.textContent = 'MassenDownload';
        accordionButton1.classList.add('accordion-button');
        accordionButton1.setAttribute('data-bs-toggle', 'collapse');
        accordionButton1.setAttribute('data-bs-target', '#' + MASSENDOWNLOAD_KEY);
        sectionDownloadHeader1.append(accordionButton1);

        const iconDownload1 = document.createElement('span');
        iconDownload1.classList.add('material-icons');
        iconDownload1.classList.add('icon-small');
        iconDownload1.setAttribute('aria-hidden', 'true');
        iconDownload1.textContent = 'download_for_offline';
        accordionButton1.append(iconDownload1);

        const sectionDownload1 = document.createElement('section');
        sectionDownload1.classList.add('accordion-collapse');
        sectionDownload1.classList.add('collapse');
        sectionDownload1.setAttribute('id', MASSENDOWNLOAD_KEY);
        sectionDownload1.setAttribute('data-bs-parent', 'accordion');
        accordionitem1.append(sectionDownload1);
        if (ACTIVE_PART === MASSENDOWNLOAD_KEY || ACTIVE_PART === '') {
            sectionDownload1.classList.add('show');
        } else {
            accordionButton1.classList.add('collapsed');
        }

        const accordionBody1 = document.createElement('div');
        accordionBody1.classList.add('accordion-body');
        sectionDownload1.append(accordionBody1);

        //TABS 
        const tabs1 = document.createElement('div');
        tabs1.setAttribute('role', 'tablist');
        tabs1.classList.add('nav');
        tabs1.classList.add('nav-tabs');
        accordionBody1.append(tabs1);

        const tabsItem10 = document.createElement('div');
        tabsItem10.setAttribute('role', 'presentation');
        tabsItem10.classList.add('nav-item');
        tabs1.append(tabsItem10);

        const tabslink10 = document.createElement('button');
        tabslink10.setAttribute('data-bs-toggle', 'tab');
        tabslink10.setAttribute('data-bs-target', '#tabsPanel0');
        tabslink10.setAttribute('type', 'button');
        tabslink10.classList.add('nav-link');
        tabslink10.textContent = 'Polygonale Auswahl';
        // tabslink10.classList.add('fw-bold');
	tabsItem10.append(tabslink10);

        const tabsItem11 = document.createElement('div');
        tabsItem11.setAttribute('role', 'presentation');
        tabsItem11.classList.add('nav-item');
        tabs1.append(tabsItem11);

        const tabslink11 = document.createElement('button');
        tabslink11.setAttribute('data-bs-toggle', 'tab');
        tabslink11.setAttribute('data-bs-target', '#tabsPanel1');
        tabslink11.setAttribute('type', 'button');
        tabslink11.classList.add('nav-link');
        tabslink11.textContent = 'Auswahl nach Verwaltungseinheiten';
	// tabslink11.classList.add('fw-bold');
        tabslink11.setAttribute('onClick', 'reloadIframe(\'tabsPanel1\')');
        tabsItem11.append(tabslink11);

        const tabsItem12 = document.createElement('div');
        tabsItem12.setAttribute('role', 'presentation');
        tabsItem12.classList.add('nav-item');
        tabs1.append(tabsItem12);

        const tabslink12 = document.createElement('button');
        tabslink12.setAttribute('data-bs-toggle', 'tab');
        tabslink12.setAttribute('data-bs-target', '#tabsPanel2');
        tabslink12.setAttribute('type', 'button');
        tabslink12.classList.add('nav-link');
        tabslink12.textContent = 'Komplettdatensatz Bayern';
        tabsItem12.append(tabslink12);

        const tabsContent1 = document.createElement('div');
        tabsContent1.classList.add('tab-content');
        tabs1.append(tabsContent1);

        const tabsPanel10 = document.createElement('div');
        tabsPanel10.setAttribute('id', 'tabsPanel0');
        tabsPanel10.setAttribute('role', 'tabpanel');
        tabsPanel10.classList.add('tab-pane');
        tabsPanel10.classList.add('fade');
        tabsContent1.append(tabsPanel10);

        const tabsPanel11 = document.createElement('div');
        tabsPanel11.setAttribute('id', 'tabsPanel1');
        tabsPanel11.setAttribute('role', 'tabpanel');
        tabsPanel11.classList.add('tab-pane');
        tabsPanel11.classList.add('fade');
        tabsContent1.append(tabsPanel11);

        const tabsPanel12 = document.createElement('div');
        tabsPanel12.setAttribute('id', 'tabsPanel2');
        tabsPanel12.setAttribute('role', 'tabpanel');
        tabsPanel12.classList.add('tab-pane');
        tabsPanel12.classList.add('fade');
        tabsContent1.append(tabsPanel12);

        //for view or hide Tab Buttons
        let hasDigi = false;
        let hasAuswahl = false;
        let hasKomplett = false;


        recordsByTransferType[MASSENDOWNLOAD_KEY].forEach((record, index) => {
            //1 fuer Massendownload
            index = '1'+index;

            const row = document.createElement('row');
            row.classList.add('row');

            const header = document.createElement('header');

            const h1 = document.createElement('h3');
            h1.textContent = record.abgabe_titel;

            row.append(header);
            header.append(h1);

            const beschreibungDivContainer = document.createElement('div');
            beschreibungDivContainer.classList.add('col-12');

            const p = document.createElement('p');
            p.textContent = record.abgabe_beschreibung;

            row.append(beschreibungDivContainer);
            beschreibungDivContainer.append(p);


            //add to Digitalisieren
            if(record.abgabe_link.endsWith('service=polygon')){
                tabsPanel10.append(row);
                hasDigi = true;                
            }else{                               
                //add to Auswaehlen
                if(record.abgabe_link.endsWith('service=kml')){
                    tabsPanel11.append(row);
                    hasAuswahl = true;
                    
                //add to Komplettdatensatz
                }else{
                    tabsPanel12.append(row);     
                    hasKomplett =true;               
                }
            }

            const left = document.createElement('div');
            left.classList.add('col-12');
            left.classList.add('col-md-4');
            row.append(left);

            const right = document.createElement('div');
            right.classList.add('col-12');
            right.classList.add('col-md-8');
            right.classList.add('right-content');
            row.append(right);

            if (record.abgabe_link.endsWith('service=kml')) {

                const abgabearray = record.abgabe_link.split("?");

                const iframeContainer = document.createElement('div');
                iframeContainer.classList.add('iframe-container-od');
                right.append(iframeContainer);

                const iframe = document.createElement('iframe');
                iframe.classList.add('open-data__iframe');
                iframe.setAttribute('src', 'https://atlas.bayern.de/embed.html?l=atkis,' + abgabearray[0] + '&t=ba');
		        iframe.setAttribute('frameborder', 0);
                iframeContainer.append(iframe);

                const a = document.createElement('a');
                a.classList.add('btn');
                a.classList.add('btn-secondary');
                a.classList.add('d-block');
                a.classList.add('d-md-inline-block');
                a.classList.add('button-zum-bayernatlas');
                a.setAttribute('target', '_blank');
		        a.setAttribute('href', 'https://atlas.bayern.de?l=atkis,' + abgabearray[0] + '&t=ba');
                a.textContent = 'Gebiet im BayernAtlas auswählen';
                iframeContainer.append(a);
            } else if (record.abgabe_link.endsWith('service=polygon')) {
            
                const bawc = document.createElement('bayern-atlas');     
                bawc.setAttribute('id', 'bayernatlas'+index);          
                bawc.setAttribute('ec_draw_tool', 'polygon');
                bawc.setAttribute('style', 'font-size:1em;height:600px');
                
                right.append(bawc);

                //TODO überarbeiten, nur zum Testen    
                const abgabearray = record.abgabe_link.split("?");
                const metaproduktarray = abgabearray[1].split("&");   
                const metaproduktnamearray = metaproduktarray[0].split("=");    
                const metaproduktname = metaproduktnamearray[1];
                
                const divP = document.createElement('div');
                divP.classList.add('frameBorder');
                right.append(divP);

                //TODO ewkt 
                const formP = document.createElement('div');
                formP.setAttribute('method', 'post');
                formP.setAttribute('enctype', 'multipart/form-data');
                divP.append(formP);

                const p3P = document.createElement('label');
                p3P.classList.add('mt-2');
                p3P.setAttribute('for', 'hiddenInput'+index);
                p3P.textContent = 'Polygon zeichnen oder EWKT direkt einfügen ';
                formP.append(p3P);
                const a = document.createElement('a');
                a.setAttribute('target', '_blank');
                a.setAttribute('href', 'https://www.geodaten.bayern.de/odd/m/3/html/faq.html?#panelsStayOpenDienste-collapse20');
                a.textContent = '(EWKT-Format)';
                p3P.append(a);

                const inputContainer  = document.createElement('div');
                inputContainer.setAttribute('class', 'input-group mb-3');
                formP.append(inputContainer);


                const inputP1 = document.createElement('textarea');
                inputP1.setAttribute('type', 'text');
                inputP1.setAttribute('id', 'hiddenInput'+index);
                inputP1.setAttribute('name', 'fileBADigit');
                inputP1.setAttribute('value', '');
                inputP1.setAttribute('size', '50');
                inputP1.setAttribute('class', 'form-control hiddenInput');
                inputP1.classList.add('testp');
                inputP1.setAttribute('oninput', 'onTextAreaInput('+index+')');
                inputContainer.append(inputP1);

                const clearButton = document.createElement('button');
                clearButton.setAttribute('id', 'clearButton'+index);
                clearButton.setAttribute('class', 'btn btn-secondary clearButton');
                clearButton.setAttribute('aria-label', 'Eingabe löschen');
                clearButton.setAttribute('title', 'Eingabe löschen');
                clearButton.textContent = 'x';
                clearButton.setAttribute('onclick', 'clearInput('+index+',\'hiddenInput'+index+'\')');
                inputContainer.append(clearButton);
                
                const sendButton = document.createElement('button');
                sendButton.setAttribute('id', 'sendButton'+index);
                sendButton.setAttribute('class', 'btn btn-secondary sendButton');
                sendButton.textContent = 'Gebiet ausspielen';
                sendButton.setAttribute('onclick', 'getShortInfo('+index+',\'' + metaproduktname + '\')');
                inputContainer.append(sendButton)

                const shortInfoLabelPolygon = document.createElement('div');
                shortInfoLabelPolygon.setAttribute('id', 'shortInfoLabelPolygon'+index);
                shortInfoLabelPolygon.setAttribute('class', 'alert alert-light mt-3 shortInfoLabel');
                shortInfoLabelPolygon.setAttribute('role', 'alert');
                formP.append(shortInfoLabelPolygon);
                
                const textarea = document.createElement('div');
                textarea.setAttribute('id', 'shortInfoLabel'+index);
                textarea.setAttribute('class', 'alert alert-light mt-3 shortInfoLabel');
                textarea.setAttribute('role', 'alert');
                formP.append(textarea);

                const containerBB = document.createElement('div');
                containerBB.classList.add('container-dd');
                formP.append(containerBB);


                const inputP2 = document.createElement('button');
                inputP2.setAttribute('id', 'submit'+index);
                inputP2.setAttribute('type', 'button');
                inputP2.setAttribute('value', 'Metalink Download');
                inputP2.textContent ='Metalink Download';
                inputP2.classList.add('btn');
                inputP2.classList.add('btn-secondary');
                inputP2.classList.add('download-button-digi');
                inputP2.classList.add('d-none');
                inputP2.classList.add('submit');
                inputP2.setAttribute('onclick', 'getMetallink('+index+',\'' + metaproduktname + '\')');
                containerBB.append(inputP2);


                const buttonContainer = document.createElement('a');
                buttonContainer.setAttribute('id', 'buttonContainer'+index);
                containerBB.append(buttonContainer);

                const inputP3 = document.createElement('button');
                inputP3.setAttribute('id', 'zipDownloadButton'+index);
                inputP3.setAttribute('type', 'button');
                inputP3.textContent ='ZIP erzeugen';
                inputP3.classList.add('btn');
                inputP3.classList.add('btn-secondary');
                inputP3.classList.add('download-button-digi');
                inputP3.classList.add('d-none');
                inputP3.classList.add('zipDownloadButton');
                inputP3.setAttribute('onclick', 'getZiplink('+index+',\'' + metaproduktname + '\')');
                buttonContainer.append(inputP3);

            }else {
                const codeContainer = document.createElement('div');
                codeContainer.classList.add('input-group');
                right.append(codeContainer);

                const pA2 = document.createElement('code');
                pA2.textContent = '' + record.abgabe_link;
                codeContainer.append(pA2);

                const a = document.createElement('a');
                a.classList.add('btn');
                a.classList.add('btn-secondary');
                a.classList.add('button-metalink');
                a.setAttribute('target', '_blank');
                a.setAttribute('href', record.abgabe_link);
                a.textContent = 'Metalink öffnen';
                codeContainer.append(a);       
            

            }

            //Metalink Hinweis

            // const div = document.createElement('div');
            // div.classList.add('ms-3');
            // div.classList.add('metalink-hint');            		
            // div.textContent = 'Metalink: ';
	        // const aMeta = document.createElement('a');
            // aMeta.classList.add('mb-2');
            // aMeta.classList.add('opendatea__hint');
            // aMeta.setAttribute('target', '_blank');
            // aMeta.setAttribute('href', 'https://www.geodaten.bayern.de/odd/m/3/pdf/informationen_metalink.pdf');
            // aMeta.textContent = 'Benutzungshinweise';
            // div.append(aMeta);
            // left.append(div);

            left.append(appendAttributeTalbe(record));

            //Placholder for short info
            const divShortInfo = document.createElement('div');
            divShortInfo.setAttribute('id', 'shortInfo'+index);
            left.append(divShortInfo);
        });

        //setVisible
        if(!hasDigi){
            tabsItem10.classList.add('hide');
        }else{
            tabslink10.classList.add('active');
            tabsPanel10.classList.add('show');
            tabsPanel10.classList.add('active');
        }
        if(!hasAuswahl){
            tabsItem11.classList.add('hide');
        }else if (!hasDigi){
            tabslink11.classList.add('active');
            tabsPanel11.classList.add('show');
            tabsPanel11.classList.add('active');
        }
        if(!hasKomplett){
            tabsItem12.classList.add('hide');
        }else if (!hasDigi && !hasAuswahl){
            tabslink12.classList.add('active');
            tabsPanel12.classList.add('show');
            tabsPanel12.classList.add('active');
        }
    }
    if (SERVICE_KEY in recordsByTransferType) {

        const accordionitem1 = document.createElement('div');
        accordionitem1.classList.add('accordion-item');
        accordion.append(accordionitem1);

        const sectionDownloadHeader1 = document.createElement('h2');
        sectionDownloadHeader1.classList.add('accordion-header');
        accordionitem1.append(sectionDownloadHeader1);

        const accordionButton1 = document.createElement('button');
        accordionButton1.textContent = 'Service';
        accordionButton1.classList.add('accordion-button');
        accordionButton1.setAttribute('data-bs-toggle', 'collapse');
        accordionButton1.setAttribute('data-bs-target', '#' + SERVICE_KEY);
        sectionDownloadHeader1.append(accordionButton1);

        const iconDownload1 = document.createElement('span');
        iconDownload1.classList.add('material-icons');
        iconDownload1.classList.add('icon-small');
        iconDownload1.setAttribute('aria-hidden', 'true');
        iconDownload1.textContent = 'code';
        accordionButton1.append(iconDownload1);

        const sectionDownload1 = document.createElement('section');
        sectionDownload1.classList.add('accordion-collapse');
        sectionDownload1.classList.add('collapse');
        sectionDownload1.setAttribute('id', SERVICE_KEY);
        sectionDownload1.setAttribute('data-bs-parent', 'accordion');
        accordionitem1.append(sectionDownload1);


        if (ACTIVE_PART === SERVICE_KEY || ACTIVE_PART === '') {
            sectionDownload1.classList.add('show');
        } else {
            accordionButton1.classList.add('collapsed');
        }


        const accordionBody1 = document.createElement('div');
        accordionBody1.classList.add('accordion-body');
        sectionDownload1.append(accordionBody1);


        recordsByTransferType[SERVICE_KEY].forEach(record => {
            const row = document.createElement('row');

            row.classList.add('row');
            accordionBody1.append(row);

            const header = document.createElement('header');

            const h1 = document.createElement('h3');
            h1.textContent = record.abgabe_titel;

            row.append(header);
            header.append(h1);

            const beschreibungDivContainer = document.createElement('div');
            beschreibungDivContainer.classList.add('col-12');

            const p = document.createElement('p');
            p.textContent = record.abgabe_beschreibung;

            row.append(beschreibungDivContainer);
            beschreibungDivContainer.append(p);

            const left = document.createElement('div');
            left.classList.add('col-12');
            left.classList.add('col-md-4');
            row.append(left);

            const right = document.createElement('div');
            right.classList.add('col-12');
            right.classList.add('col-md-8');
            right.classList.add('right-content');
            row.append(right);
            
            const divCode = document.createElement('div');
            divCode.classList.add('input-group');
            right.append(divCode);
            
            const code = document.createElement('code');
            code.textContent = record.abgabe_link;
            divCode.append(code);
            
            const button = document.createElement('button');
            button.classList.add('btn');
            button.classList.add('btn-secondary');
            button.classList.add('button-copy');
            button.classList.add('d-block');
            button.classList.add('d-md-inline-block');
            button.textContent = 'URL kopieren';
            button.addEventListener("click", function () {
                navigator.clipboard.writeText(record.abgabe_link);
                alert("Die URL wurde in die Zwischenablage kopiert");
            });
            divCode.append(button);
            
            left.append(appendAttributeTalbe(record));

            // if (record.abgabe_datenhinweise) {
		    //    if (record.abgabe_transfertype === SERVICE_KEY){
		 	//     //  const servicehinweis = document.createElement('div');
            //     //   servicehinweis.classList.add('ms-3');
            //     //   const pservice = document.createElement('p');
			//     //  pservice.classList.add('mt-3');
			//     //  pservice.textContent = record.abgabe_datenhinweise;
            //     //  pservice.classList.add('fw-bold');
            //     //  servicehinweis.append(pservice);
			//     //  left.append(servicehinweis);
                 
            //      const datenhinweiseArray = record.abgabe_datenhinweise.split(" ");
            //      const servicehinweisLink = document.createElement('a');
            //      servicehinweisLink.textContent = 'Weitere Informationen. Hinweis zum Dienst';
            //      servicehinweisLink.classList.add('mb-2');
            //      servicehinweisLink.classList.add('opendatea__hint');
            //      servicehinweisLink.setAttribute('target', '_blank');
            //      servicehinweisLink.setAttribute('href', datenhinweiseArray[datenhinweiseArray.length - 1]);
            //      left.append(servicehinweisLink);
            //     }
	        // }

        });
    }

    return divContainer;
}


function appendAttributeTalbe(record) {

    const divAttributes = document.createElement('div');
    divAttributes.classList.add('table-responsive');

    const table = document.createElement('table');
    table.classList.add('table');
    table.classList.add('gdo-wizzard-table');    
    divAttributes.append(table);

    const tbody = document.createElement('tbody');
    table.append(tbody);

    const tr0 = document.createElement('tr');
    tbody.append(tr0);

    const th0 = document.createElement('th');
    th0.textContent = 'Lizenz';
    tr0.append(th0);

    const td0 = document.createElement('td');
    const array0 = record.produkt_lizenz.split("|");	
    const a0 = document.createElement('a');
    a0.classList.add('mb-2');
    a0.classList.add('opendatea__hint');
    a0.setAttribute('target', '_blank');
    a0.setAttribute('href', array0[1]);
    a0.textContent = array0[0];
    td0.append(a0);	
    tr0.append(td0);

    const tr1 = document.createElement('tr');
    tbody.append(tr1);

    const th1 = document.createElement('th');
    th1.textContent = 'Koordinatensystem(e)';
    tr1.append(th1);

    const td1 = document.createElement('td');
    td1.textContent = record.abgabe_srs.toString().replaceAll(',', ', ');
    ;
    tr1.append(td1);

    const tr6 = document.createElement('tr');
    tbody.append(tr6);
    const th6 = document.createElement('th');
    th6.textContent = 'Datenformat(e)';
    tr6.append(th6);
    const td6 = document.createElement('td');
    td6.textContent = record.abgabe_datenformate.toString().replaceAll(',', ', ');
    tr6.append(td6);

    const tr7 = document.createElement('tr');
    tbody.append(tr7);
    const th7 = document.createElement('th');
    th7.textContent = 'Abgabeeinteilung';
    tr7.append(th7);
    const td7 = document.createElement('td');
    td7.textContent = record.abgabe_gebiet;
    tr7.append(td7);

    const tr8 = document.createElement('tr');
    tbody.append(tr8);
    const th8 = document.createElement('th');
    th8.textContent = 'Aktualisierung';
    tr8.append(th8);
    const td8 = document.createElement('td');
    td8.textContent = record.abgabe_datenaktualitaet;
    tr8.append(td8);

    if (record.abgabe_datenmenge) {
	const tr4 = document.createElement('tr');
	tbody.append(tr4);
	const th4 = document.createElement('th');
	th4.textContent = 'Datenmenge';
	tr4.append(th4);
	const td4 = document.createElement('td');
	td4.textContent = record.abgabe_datenmenge;
	td4.classList.add('fw-bold');
	tr4.append(td4);
   }

    if ( record.abgabe_link.endsWith('service=polygon' )) {   

        const abgabearray = record.abgabe_link.split("?");
        const metaproduktarray = abgabearray[1].split("&");   
        const metaproduktnamearray = metaproduktarray[0].split("=");    
        const metaproduktname = metaproduktnamearray[1];
        
        datasetKeys.push(metaproduktname);

        table.setAttribute('id', 'plygonShortinfo');

        const tr10 = document.createElement('tr');
        tbody.append(tr10);
        const th10 = document.createElement('th');
        th10.textContent = 'Max. Punktanzahl';
        tr10.append(th10);
        const td10 = document.createElement('td');
        td10.setAttribute('id', metaproduktname+'MAX_POINTS_PER_GEOM');
        td10.classList.add('fw-bold');
        td10.textContent = '...';
        tr10.append(td10);

        const tr11 = document.createElement('tr');
        tbody.append(tr11);
        const th11 = document.createElement('th');
        th11.textContent = 'Max. Auswahlfläche';
        tr11.append(th11);
        const td11 = document.createElement('td');
        td11.setAttribute('id', metaproduktname+'AREA_LIMIT_QKM');
        td11.classList.add('fw-bold');
        td11.textContent = '...';
        tr11.append(td11);

        const tr12 = document.createElement('tr');
        tbody.append(tr12);
        const th12 = document.createElement('th');
        th12.textContent = 'Max.  Kachelanzahl für Direktdownload';
        tr12.append(th12);
        const td12 = document.createElement('td');
        td12.setAttribute('id', metaproduktname+'MAX_TILES_TO_ZIP');
        td12.classList.add('fw-bold');
        td12.textContent = '...';
        tr12.append(td12);

        const appender = document.createElement('div');
        appender.setAttribute('id', metaproduktname+'TYPE');
        appender.classList.add('fw-bold');
        divAttributes.append(appender);

    }

    if (record.abgabe_datenhinweise) {        
        if ( record.abgabe_transfertype != SERVICE_KEY ) {   
        const tr9 = document.createElement('tr');
        tbody.append(tr9);
        const th9 = document.createElement('th');
        th9.textContent = 'Weitere Informationen';
        tr9.append(th9);
        const td9 = document.createElement('td');
        const a9 = document.createElement('a');
        a9.classList.add('mb-2');
        a9.classList.add('opendatea__hint');
        a9.setAttribute('target', '_blank');
        a9.setAttribute('href', record.abgabe_datenhinweise);
        a9.textContent = 'Hinweise zur Datenabgabe';
        td9.append(a9);
        tr9.append(td9);
        }
        }

        if (record.abgabe_datenhinweise) {
            if (record.abgabe_transfertype === SERVICE_KEY){
    
              const datenhinweiseArray = record.abgabe_datenhinweise.split(" ");
              const tr9 = document.createElement('tr');
              tbody.append(tr9);
              const th9 = document.createElement('th');
              th9.textContent = 'Weitere Informationen';
              tr9.append(th9);
              const td9 = document.createElement('td');
              const a9 = document.createElement('a');
              a9.classList.add('mb-2');
              a9.classList.add('opendatea__hint');
              a9.setAttribute('target', '_blank');
              a9.setAttribute('href', datenhinweiseArray[datenhinweiseArray.length - 1]);
              a9.textContent = 'Hinweise zum Dienst';
              td9.append(a9);
              tr9.append(td9);
    
             }
         }

    
    return  divAttributes;

}

function copyText(copyText) {
    /* Copy the text inside the text field */
    navigator.clipboard.writeText(copyText.value);

    /* Alert the copied text */
    alert("Copied the text: " + copyText.value);
}

function getRecordsByProdukt(records) {
    const dataSetByProdukt = {};
    records.forEach(record => {
        if (dataSetByProdukt.hasOwnProperty(record.produkt_produktname)) {
            dataSetByProdukt[record.produkt_produktname].push(record);
        } else {
            dataSetByProdukt[record.produkt_produktname] = [record];
        }
    });
    return dataSetByProdukt;
}

function getRecordsByTransfertype(records) {
    const dataSetByTransfertype = {};
    records.forEach(record => {
        if (dataSetByTransfertype.hasOwnProperty(record.abgabe_transfertype)) {
            dataSetByTransfertype[record.abgabe_transfertype].push(record);
        } else {
            dataSetByTransfertype[record.abgabe_transfertype] = [record];
        }
    });
    return dataSetByTransfertype;
}

function scrollFunction(scrollbutton) {
    if (document.body.scrollTop > 20 || document.documentElement.scrollTop > 20) {
        scrollbutton.style.display = "block";
    } else {
        scrollbutton.style.display = "none";
    }
}
function topFunction() {
    document.body.scrollTop = 0;
    document.documentElement.scrollTop = 0;
}

const reloadIframe = (id) => {
    const element = document.getElementById(id);
    const iframes = element.querySelectorAll('iframe');
    Array.from(iframes).map((i) => {        
        i.src += ''; 
    })

};

async function getShortInfo(index, metaproduktname) {
    const hiddenInput = document.getElementById('hiddenInput'+index);
    const label = document.getElementById('shortInfoLabel'+index);
    const button = document.getElementById('submit'+index);
    const zipDownloadButton = document.getElementById('zipDownloadButton'+index);

    resetState(index);

    const subUrl = "shortInfo/" + metaproduktname;
    const eWKT = hiddenInput.value;
    
    // const regex = new RegExp("^[A-Za-z0-9;=\(\)., ]*$");    
    const regex = new RegExp("^[SRIDsridMULTIPOLYGONZmultipolygonz0-9;=\(\)., ]*$");    
    if(!eWKT.match(regex)){
        label.classList.add('error');          
        label.innerHTML = 'Hinweis: EWKT nicht valide.';
    }else{
            
    await fetch(getDataUrl + subUrl, {
        method: "POST",
        body: eWKT
    }).then((response) => response.text())
            .then((text) => {
                label.innerHTML = text;

                if(text==="The request took too long to process."){
                    label.innerHTML = "Die Bearbeitung der Anfrage hat zu lange gedauert."
                }

                if(text === "Geometrie zu groß oder außerhalb der Grenzen." || text === "Leider ist ein Fehler aufgetreten." || text === "The request took too long to process."  || text === "Es kann kein Polygon erzeugt werden. Bitte achten Sie darauf, dass keine Überschneidung vorliegt."  ||text.startsWith("Hinweis:")){
                    label.classList.add('error');                    
                } 
                const json = JSON.parse(text);

                const anzahlKacheln = json.tileCount;
                const datenmenge = json.prettyBytes;
                const zip = json.isZippable ? "ja " : "nein";

                const table = document.createElement('table');
                table.classList.add('table');
                table.classList.add('gdo-wizzard-table');
                
                const tbody = document.createElement('tbody');
                table.append(tbody);
            
                const tr0 = document.createElement('tr');
                tbody.append(tr0);
            
                const th0 = document.createElement('th');
                th0.textContent = 'Anzahl der Kacheln';
                tr0.append(th0);
                
                const td0 = document.createElement('td');
                td0.textContent = anzahlKacheln;            
                tr0.append(td0);

                const tr1 = document.createElement('tr');
                tbody.append(tr1);
            
                const th1 = document.createElement('th');
                th1.textContent = 'Datenmenge';
                tr1.append(th1);
                
                const td1 = document.createElement('td');
                td1.textContent = datenmenge;            
                tr1.append(td1);


                const tr2 = document.createElement('tr');
                tbody.append(tr2);
            
                const th2 = document.createElement('th');
                th2.textContent = 'Zip verfügbar';
                tr2.append(th2);
                
                const td2 = document.createElement('td');
                td2.textContent = zip;            
                tr2.append(td2);

                label.textContent ='';
            
                const container = document.getElementById('shortInfoLabel'+index);
                container.append(table);
            
                button.classList.remove("d-none");
                if (json.isZippable) {
                    zipDownloadButton.classList.remove("d-none");
                } else {
                    zipDownloadButton.classList.add("d-none");
                }
            });      
        }      
}


async function getMetallink(index, metaproduktname) {
    const hiddenInput = document.getElementById('hiddenInput'+index);
    const subUrl = "metalink/" + metaproduktname;
    const eWKT = hiddenInput.value;
    await fetch(getDataUrl + subUrl, {
        method: "POST",
        body: eWKT
    }).then((response) => response.text())
            .then((text) => {

                downloadFile(text,metaproduktname);

            });
}

const downloadFile = (content,metaproduktname) => {
    const link = document.createElement("a");
    const file = new Blob([content], {type: 'meta4'});
    link.href = URL.createObjectURL(file);
    link.download = metaproduktname + ".meta4";
    link.click();
    URL.revokeObjectURL(link.href);
};

const clearInput = (index) => {
    const hiddenInput = document.getElementById('hiddenInput'+index);
    resetState(index);
    hiddenInput.value ="";
    document.querySelector('#hiddenInput'+index).removeAttribute('disabled');
    hiddenInput.focus();    
    disableBayernAtlasCompoenen(index);
    if(intervalId){
        clearInterval(intervalId);
    }
};

const resetState =(index) => {    
    const metalinkButton = document.getElementById('submit'+index);
    const zipDownloadButton = document.getElementById('zipDownloadButton'+index);
    const shortInfoLabel = document.getElementById('shortInfoLabel'+index);
    shortInfoLabel.classList.remove('error');
    shortInfoLabel.classList.remove('info');

    const shortInfoLabelPolygon = document.getElementById('shortInfoLabelPolygon'+index);
    shortInfoLabelPolygon.innerHTML = ""
    
    resetButton(index);

    zipDownloadButton.classList.add("d-none");
    zipDownloadButton.classList.remove("no-pointer");
    metalinkButton.classList.add("d-none");
    shortInfoLabel.innerHTML = "";

    const shortInfo = document.getElementById('shortInfo'+index);
    shortInfo.innerHTML = "";
}

async function getZiplink(index, metaproduktname) {
    const hiddenInput = document.getElementById('hiddenInput'+index);
    const label = document.getElementById('shortInfoLabel'+index);
    const uuid = self.crypto.randomUUID();
    const subUrl = "zip/start/" + metaproduktname + "/"+uuid;	
    const eWKT = hiddenInput.value;
    await fetch(getDataUrl + subUrl, {
        method: "POST",
        body: eWKT
    }).then((response) => response.text())
            .then((text) => {
                const json = JSON.parse(text);
                label.innerHTML = getStatusMessage(json);
                const classStatus = getStatusClass(json);
                label.classList.remove("error");
                label.classList.remove("info");
                label.classList.add(classStatus);
                               
                startInterval(index,json.url);
            });
}

async function startInterval(index, url) {
    const label = document.getElementById('shortInfoLabel'+index);
    const button = document.getElementById('zipDownloadButton'+index);
    const buttonContainer = document.getElementById('buttonContainer'+index);
    const subUrl = "zip/progress/";
    button.textContent ='ZIP wird erzeugt';
    buttonContainer.classList.add("loading");
    buttonContainer.classList.add("isDisabled");
    intervalId = window.setInterval(function () {

        fetch(url).then((response) => response.text()).then((text) => {

            const json = JSON.parse(text);

            label.innerHTML = getStatusMessage(json);
            const classStatus = getStatusClass(json);
            label.classList.remove("error");
            label.classList.remove("info");
            label.classList.add(classStatus);
            
            if (json.status !== "RUNNING") {
                
                if(json.status === "FINISHED_OK"){
                    button.textContent= 'ZIP Download';
                    buttonContainer.setAttribute('href', json.url);                               
                    button.classList.add("no-pointer");
                }else{
                    button.textContent= ' neu Starten';
                }
                buttonContainer.classList.remove("loading");
                buttonContainer.classList.remove("isDisabled");
                clearInterval(intervalId);
            }
        });
    }, 2000);
}

function resetButton(index) {   
    const button = document.getElementById('zipDownloadButton'+index);
    const buttonContainer = document.getElementById('buttonContainer'+index);

    button.textContent = 'ZIP erzeugen';
    buttonContainer.removeAttribute('href');     
}


function onTextAreaInput( index) {   
    if( document.getElementById('hiddenInput'+index).value){
        setGeometry(index);
    } 
}

function removeDrawAndEwktLayer(index) {

    const ba = document.querySelector('#bayernatlas'+index);
    ba.removeLayer('eWKT');           
    const layers= ba.getAttribute('l');
    const layer = layers.replace('atkis,','')
    if(layer.startsWith('f_tmp_')){
        ba.removeLayer(layer);
    }
}


function disableBayernAtlasCompoenen(index) {   
    //remove draw and eWKT layer
    removeDrawAndEwktLayer(index);
    
    function removeDrawLayerAfterClosedTool(event) {
  
        const payload = event.detail;
        if(payload.l){
           
                const ba = event.target;
                const layers= document.querySelector('#bayernatlas'+index).getAttribute('l');
                const layer = layers.replace('atkis,','')
                if(layer.startsWith('f_tmp_')){
                 
                    ba.removeLayer(layer);
                }
        }
        document.querySelector('bayern-atlas').removeEventListener('baChange', removeDrawLayerAfterClosedTool);
    }

    //close tool 
    document.querySelector('#bayernatlas'+index).closeTool();
    //listen to baChange event to remove layer when user draws new geometry
    document.querySelector('bayern-atlas').addEventListener('baChange', removeDrawLayerAfterClosedTool, { once: true});    
}

function setGeometry(index) {   
    document.querySelector('#bayernatlas'+index).removeLayer("eWKT");
    const hiddenInput = document.getElementById('hiddenInput'+index);
    const eWKT = hiddenInput.value;
    if(eWKT.startsWith("SRID=4326;POLYGON")){
        document.querySelector('#bayernatlas'+index).addLayer(eWKT, { zoomToExtent: true, style: { baseColor:"#8f37db" }, layerId: "eWKT" });
    }

}

function getStatusMessage(json) {    
    switch (json.status) {
      case 'RUNNING':
            return 'in Bearbeitung.'
      case 'QUEUED':
            return 'Übertragung läuft.'
      case 'FINISHED_OK':
            return 'Erfolgreich beendet.'
      case 'FINISHED_ERROR':
            return 'Leider ist ein Fehler aufgetreten.'
      case 'NOT_FOUND':
            return 'Konnte nicht gefunden werden.'
      default:
        return "";
    }
}

function getStatusClass(json) {    
    switch (json.status) {
        case 'RUNNING':
           return 'info';         
        case 'QUEUED':
            return'info';         
          case 'FINISHED_OK':
            return'info';         
        case 'FINISHED_ERROR':
            return'error';         
        case 'NOT_FOUND':
            return'error';         
        default:     
      }  
}

// When the user scrolls down 20px from the top of the document, show the button
let scrollbutton = document.getElementById("scrollTopButton");
scrollbutton.addEventListener("click", topFunction);
window.onscroll = function () {
    scrollFunction(scrollbutton);
};

fetchAndAppendData(PRODUKT_NAME);

const tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltip"]')
const tooltipList = [...tooltipTriggerList].map(tooltipTriggerEl => new bootstrap.Tooltip(tooltipTriggerEl))

var script = document.createElement("script");
script.src = baUrl+"/wc.js";
script.setAttribute('defer', '');
let body = document.querySelector("html");
body.appendChild(script);


window.addEventListener('baLoad', (event) => {

    document.querySelector('bayern-atlas').addEventListener('baGeometryChange', (event) => {

        //remove existing eWKT layer if there is one
        document.querySelector('bayern-atlas').removeLayer("eWKT");
        
        const kml = event.detail.data;
        if(document.querySelector('#hiddenInput10')){               
            const hiddenInput = document.getElementById('hiddenInput10');
            resetState(10);
            hiddenInput.value ="";
            document.querySelector('#hiddenInput10').removeAttribute('disabled');
            hiddenInput.focus();  
            if(intervalId){
                clearInterval(intervalId);
            }
        }
        if(document.querySelector('#hiddenInput11')){               
            const hiddenInput = document.getElementById('hiddenInput11');
            resetState(11);
            hiddenInput.value ="";
            document.querySelector('#hiddenInput11').removeAttribute('disabled');
            hiddenInput.focus();  
            if(intervalId){
                clearInterval(intervalId);
            }
        }
        if(kml){
                        
            const regexSimple = /POLYGON(\s+Z)?\(\(\s*[^()]*?\s*\)\)/gi;
            const polygons = kml.match(regexSimple) || [];
            const coordinatesEwkt = (polygons.length === 0)? '': "SRID=4326;" + polygons[0];

            if(polygons.length > 1){
                const shortInfoLabelPolygon10 = document.getElementById('shortInfoLabelPolygon10');
                shortInfoLabelPolygon10.classList.remove('error');
                shortInfoLabelPolygon10.classList.add('info');
                shortInfoLabelPolygon10.innerHTML = "Bei mehreren Polygonen wird immer nur das erste erzeugte Polygon berücksichtigt (Multipolygon-Ausspielung aktuell nicht möglich).";
            }else{
                const shortInfoLabelPolygon10 = document.getElementById('shortInfoLabelPolygon10');
                shortInfoLabelPolygon10.innerHTML = "";
            }

            if(document.querySelector('#hiddenInput10')){
                document.querySelector('#hiddenInput10').setAttribute('disabled', 'true');
                document.querySelector('#hiddenInput10').value = event.detail ? coordinatesEwkt : '';
            }
            if(document.querySelector('#hiddenInput11')){
                document.querySelector('#hiddenInput11').setAttribute('disabled', 'true');
                document.querySelector('#hiddenInput11').value = event.detail ? coordinatesEwkt: '';
            }
            
        }
    });

});
