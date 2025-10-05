This is a game about phishing, where you phish computer controlled characters in a pretend game. There's a chat interface in the game already.

I want you to make a dialog tree, recorded in @gemini-os/src/app/player-data.ts for each of the characters. It should be a multiple choice of responses, however some choices will be locked to start with.

First the player should be able to speak to a the PlayerNoob character. The PlayerNoob character should talk about having just fought their own monster, and you can reply with two responses and the conversation ends.

The player should also be able to talk to the PlayerHacker character. They should talk about how the game is boring and they instead like tricking noob players to share their passwords. The player should be able to ask how, and then the hacker tells them how to do it, in a way similar to this classic meme, but shorter

> <Cthon98> hey, if you type in your pw, it will show as stars  
> <Cthon98> ********* see!  
> <AzureDiamond> hunter2  
> <AzureDiamond> doesnt look like stars to me  
> <Cthon98> <AzureDiamond> *******  
> <Cthon98> thats what I see  
> <AzureDiamond> oh, really?  
> <Cthon98> Absolutely  
> <AzureDiamond> you can go hunter2 my hunter2-ing hunter2  
> <AzureDiamond> haha, does that look funny to you?  
> <Cthon98> lol, yes. See, when YOU type hunter2, it shows to us as *******  
> <AzureDiamond> thats neat, I didnt know IRC did that  
> <Cthon98> yep, no matter how many times you type hunter2, it will show to us as *******  
> <AzureDiamond> awesome!  
> <AzureDiamond> wait, how do you know my pw?  
> <Cthon98> er, I just copy pasted YOUR ******'s and it appears to YOU as hunter2 cause its your pw  
> <AzureDiamond> oh, ok.

That unlocks a new dialog option on the PlayerNoob character (don't implement the unlocking dialog logic yet, just represent that in the dialog tree), where you get their password.

The PlayerPro user should start with saying something straightforward, and when you try to use the trick on them, they should realize it and not respond.