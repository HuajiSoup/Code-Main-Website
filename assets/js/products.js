$(document).ready(function (){
    init();
    $.getJSON("./assets/common/products-links.json", function (data) {
        for (let i = 0; i < data.products.length; i++) {
            const di = data.products[i];
            $("main .textboard .products").append(
                `<div class="product">`+
                    `<div class="pintro">`+
                        `<div class="icon" style="background-image:url('${data.intro_path}/${di.file}/icon.png')"></div>`+
                        `<div class="box"></div>`+
                    `</div>`+
                    `<div class="pbuttons">`+
                        (di.download ? `<a href="${data.file_path}/${di.download_path}" target="_blank" class="pbutton download-btn"></a>` : "")+
                        (di.src ? `<a href="${di.src_path}" target="_blank" class="pbutton code-btn"></a>` : "")+
                    `</div>`+
                `</div>`
            ).find(".product .pintro .box").eq(i).load(`${data.intro_path}/${di.file}/index.html`);
        }
    }).done(function (){
        $(".product .pbuttons .download-btn").html(`<span class="ico"></span><p>下载</p>`);
        $(".product .pbuttons .code-btn").html(`<span class="ico"></span><p>源码</p>`);
    });
});