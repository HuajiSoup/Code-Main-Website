$(document).ready(function (){
    const name = new URLSearchParams(window.location.search).get("name");
    const path = `https://storage.huaji-universe.top/lab/${name}`; // change me !!!
    
    $.getJSON(`${path}/main.json`, function (data){
        document.title += data.title;
        $(".table .box#view-box h1").html(data.title);
        $(".table .box#view-box .view").load(`${path}/main.html`, function (){
            $("#code-html textarea").val($(".table .box#view-box .view").html());
        });
        $(".table .box#view-box style").load(`${path}/main.css`, function (){
            $("#code-css textarea").val($(".table .box#view-box style").html());
        });
        if (data.js) {
            $(".table .box#view-box script").load(`${path}/main.js`, function (){
                $("#code-js textarea").val($(".table .box#view-box script").html());
            });
        } else {
            $("#code-js textarea").val("");
        }
    });

    $("#code-html textarea").blur(function (){
        $(".table .box#view-box .view").html($("#code-html textarea").val());
    });
    $("#code-css textarea").blur(function (){
        $(".table .box#view-box style").html($("#code-css textarea").val());
    });
    $("#code-js textarea").blur(function (){
        $(".table .box#view-box script").html($("#code-js textarea").val());
    });
})