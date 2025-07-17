$(document).ready(function (){
    init();
    $.getJSON("./assets/common/things-links.json", function (data) {
        for (let i = 0; i < data.links.length; i++) {
            const di = data.links[i];    
            $("main .row .card-container").append(
                `<div class="box">`+
                    `<a class="card" href="${data.html_path}/${di.file}.html">`+
                        (di.icon === "" ? "" : `<span class="icon" style="background-image:url(${data.icon_path}/${di.icon}.png)"></span>`)+
                        `<div><h3>${di.title}</h3><p>${di.desc}</p></div>`+
                    `</a>`+
                `</div>`
            );
        }
    });
});