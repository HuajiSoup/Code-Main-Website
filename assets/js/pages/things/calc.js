var title = $("#title");
var text1 = $("#num1");
var text2 = $("#num2");
var answer = $("#ans");
var btnSub = $("#submit");
var btnNext = $("#next");
var bg = $("body");

btnNext.hide();
btnSub.click(function() {
    let num1 = parseInt(text1.text());
    let num2 = parseInt(text2.text());
    let ans_text = answer.val();
    let ans = parseInt(ans_text);
    let correct = num1 + num2;
    if (ans_text == ans.toString() && ans == correct) {
        title.text("正确").css("color","green");
        answer.css("color","green");
        btnSub.hide();
        btnNext.show();
    } else {
        title.text("错误").css("color","red");
        answer.css("color","red");
        bg.animate({backgroundColor:"red"}, 0);
        bg.animate({backgroundColor:"rgb(255, 246, 127)"}, 314);
    }
});

btnNext.click(function() {
    let num1 = Math.floor(Math.random()*2000000)-1000000;
    let num2 = Math.floor(Math.random()*2000000)-1000000;
    text1.text(num1);
    text2.text(num2);
    title.text("算数").css("color","black");
    answer.val("").css("color","black");
    btnSub.show();
    btnNext.hide();
});