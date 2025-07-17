const supportsMask = window.CSS && window.CSS.supports("mask", "url(./res/icon-help.png)");
let menuShowed = false;
var showMenu = (function () {
    if (menuShowed = !menuShowed) {
        $("header .menu").css("width", 180);
        $("header .menu .box").css("display", "flex");
        $("header .cover").css("display", "inline");
    } else {
        $("header .menu").css("width", 0);
        $("header .cover").css("display", "none");
    }
});
var init = (function (isIndex) {
    var linkNum;
    // main load
    $("header").load("./assets/common/template-header.html", function () {
        $("footer").load("./assets/common/template-footer.html", function () {
            $.getJSON("./assets/common/main-links.json", function (data) {
                linkNum = data.links.length;
                for (let i = 0; i < linkNum; i++) {
                    const di = data.links[i];
                    $("header .main-menu").append(
                        `<div class="box">`+
                            `<a href="${data.html_path}/${di.file}.html">`+
                                `<span class="ico" style="`+(
                                    supportsMask ? `mask-image: url(${data.icon_path}/icon-${di.icon}.svg); -webkit-mask-image: url(${data.icon_path}/icon-${di.icon}.svg);`
                                                : `background-image: url(${data.icon_path_old}/icon-${di.icon}.png);`
                                )+`"></span>`+
                                `<p><b>${di.title}</b></p>`+
                            `</a>`+
                        '</div>'
                    );
                }
            }).done(function () {
                if (isIndex) {
                    $("main .portals .card-container").html($("header .main-menu").html()).find("a").attr("class","pbutton");
                }
                for (let i = 0; i < linkNum; i++) {
                    $("header .main-menu .box").eq(i).css("animation-fill-mode", "both").css("animation-delay", `${30+i*30}ms`).css("display", "none");
                }
            }).fail(function () {
                $("header .main-menu").append(`<p>列表加载失败 :(</p>`);
            }).always(function () {
                $("header .top .logo, header .cover, header .menu .exit").click(showMenu);
            });
        });

        // sth else
        $("[data-img]").each(function (){$(this).prepend(`<img src="${$(this).attr("data-img")}" />`)});
    });
});