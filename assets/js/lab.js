$(document).ready(function (){
    init();

    const path = "https://storage.huaji-universe.top/lab"; // change me!!!
    $.getJSON(`${path}/items.json`, function (data) {
        const container = $("main .textboard .box .row .card-container");
        for (let i = 0; i < data.length; i++) {
            const name = data[i];
            $.getJSON(`${path}/${name}/main.json`,function (data_div) {
                const title = data_div.title;
                container.prepend(
                    `<div class="box" id="box-${i}">`+
                        `<style></style>`+
                        `<div class="view"></div>`+
                        `<a class="view-btn" href="./pages/lab/view.html?name=${name}"><h3>${title}</h3></a>`+
                    `</div>`
                );
            }).done(function (){
                container.find(`#box-${i} .view`).load(`${path}/${name}/main.html`);
                container.find(`#box-${i} style`).load(`${path}/${name}/main.css`);
            });
        }
    });
});