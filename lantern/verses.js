// Every line of Scripture in the game lives here and nowhere else, so the wording can be checked in one place
// and changed in one place. Jesus and the angels only ever say lines from this table.
"use strict";
const BIBLE = window.BIBLE_ || "NIV"; // "NIV" or "WEB" (World English Bible, public domain)
const NOTICE = {
  NIV: "Scripture taken from the Holy Bible, NEW INTERNATIONAL VERSION®, NIV® Copyright © 1973, 1978, 1984, 2011 by Biblica, Inc.® Used by permission. All rights reserved worldwide.",
  WEB: "Scripture taken from the World English Bible, which is in the public domain."
};
// id: [where it is, NIV words, WEB words]
const VERSE = {
  ruler: ["Micah 5:2", "But you, Bethlehem Ephrathah, though you are small among the clans of Judah, out of you will come for me one who will be ruler over Israel.", "But you, Bethlehem Ephrathah, being small among the clans of Judah, out of you one will come out to me that is to be ruler in Israel."],
  child: ["Isaiah 9:6", "For to us a child is born, to us a son is given.", "For a child is born to us. A son is given to us."],
  immanuel: ["Matthew 1:23", "They will call him Immanuel (which means “God with us”).", "They shall call his name Immanuel, which is, being interpreted, “God with us.”"],
  manger: ["Luke 2:7", "She wrapped him in cloths and placed him in a manger, because there was no guest room available for them.", "She wrapped him in bands of cloth, and laid him in a feeding trough, because there was no room for them in the inn."],
  joy: ["Luke 2:10", "Do not be afraid. I bring you good news that will cause great joy for all the people.", "Don't be afraid, for behold, I bring you good news of great joy which will be to all the people."],
  savior: ["Luke 2:11", "Today in the town of David a Savior has been born to you; he is the Messiah, the Lord.", "For there is born to you today, in David's city, a Savior, who is Christ the Lord."],
  sign: ["Luke 2:12", "This will be a sign to you: You will find a baby wrapped in cloths and lying in a manger.", "This is the sign to you: you will find a baby wrapped in strips of cloth, lying in a feeding trough."],
  glory: ["Luke 2:14", "Glory to God in the highest heaven, and on earth peace to those on whom his favor rests.", "Glory to God in the highest, on earth peace, good will toward men."],
  across: ["Mark 4:35", "Let us go over to the other side.", "Let's go over to the other side."],
  drown: ["Mark 4:38", "Teacher, don't you care if we drown?", "Teacher, don't you care that we are dying?"],
  still: ["Mark 4:39", "Quiet! Be still!", "Peace! Be still!"],
  afraid: ["Mark 4:40", "Why are you so afraid? Do you still have no faith?", "Why are you so afraid? How is it that you have no faith?"],
  obey: ["Mark 4:41", "Who is this? Even the wind and the waves obey him!", "Who then is this, that even the wind and the sea obey him?"],
  children: ["Mark 10:14", "Let the little children come to me, and do not hinder them, for the kingdom of God belongs to such as these.", "Allow the little children to come to me! Don't forbid them, for God's Kingdom belongs to such as these."],
  buy: ["John 6:5", "Where shall we buy bread for these people to eat?", "Where are we to buy bread, that these may eat?"],
  loaves: ["John 6:9", "Here is a boy with five small barley loaves and two small fish, but how far will they go among so many?", "There is a boy here who has five barley loaves and two fish, but what are these among so many?"],
  sit: ["John 6:10", "Have the people sit down.", "Have the people sit down."],
  gather: ["John 6:12", "Gather the pieces that are left over. Let nothing be wasted.", "Gather up the broken pieces which are left over, that nothing be lost."],
  bread: ["John 6:35", "I am the bread of life. Whoever comes to me will never go hungry, and whoever believes in me will never be thirsty.", "I am the bread of life. Whoever comes to me will not be hungry, and whoever believes in me will never be thirsty."],
  hundred: ["Luke 15:4", "Suppose one of you has a hundred sheep and loses one of them. Doesn't he leave the ninety-nine in the open country and go after the lost sheep until he finds it?", "Which of you men, if you had one hundred sheep, and lost one of them, wouldn't leave the ninety-nine in the wilderness, and go after the one that was lost, until he found it?"],
  rejoice: ["Luke 15:6", "Rejoice with me; I have found my lost sheep.", "Rejoice with me, for I have found my sheep which was lost!"],
  shepherd: ["John 10:11", "I am the good shepherd. The good shepherd lays down his life for the sheep.", "I am the good shepherd. The good shepherd lays down his life for the sheep."],
  mercy: ["Mark 10:47", "Jesus, Son of David, have mercy on me!", "Jesus, you son of David, have mercy on me!"],
  call: ["Mark 10:49", "Call him.", "Call him."],
  cheer: ["Mark 10:49", "Cheer up! On your feet! He's calling you.", "Cheer up! Get up. He is calling you!"],
  want: ["Mark 10:51", "What do you want me to do for you?", "What do you want me to do for you?"],
  see: ["Mark 10:51", "Rabbi, I want to see.", "Rabboni, that I may see again."],
  healed: ["Mark 10:52", "Go, your faith has healed you.", "Go your way. Your faith has made you well."],
  light: ["John 8:12", "I am the light of the world. Whoever follows me will never walk in darkness, but will have the light of life.", "I am the light of the world. He who follows me will not walk in the darkness, but will have the light of life."],
  comedown: ["Luke 19:5", "Zacchaeus, come down immediately. I must stay at your house today.", "Zacchaeus, hurry and come down, for today I must stay at your house."],
  four: ["Luke 19:8", "If I have cheated anybody out of anything, I will pay back four times the amount.", "If I have wrongfully exacted anything of anyone, I restore four times as much."],
  lost: ["Luke 19:10", "For the Son of Man came to seek and to save the lost.", "For the Son of Man came to seek and to save that which was lost."],
  needs: ["Mark 11:3", "The Lord needs it and will send it back here shortly.", "The Lord needs him; and immediately he will send him back here."],
  hosanna: ["John 12:13", "Hosanna! Blessed is he who comes in the name of the Lord! Blessed is the king of Israel!", "Hosanna! Blessed is he who comes in the name of the Lord, the King of Israel!"],
  feet: ["John 13:14", "Now that I, your Lord and Teacher, have washed your feet, you also should wash one another's feet.", "If I then, the Lord and the Teacher, have washed your feet, you also ought to wash one another's feet."],
  love: ["John 13:34", "A new command I give you: Love one another. As I have loved you, so you must love one another.", "A new commandment I give to you, that you love one another. Just as I have loved you, you also love one another."],
  body: ["Luke 22:19", "This is my body given for you; do this in remembrance of me.", "This is my body which is given for you. Do this in memory of me."],
  world: ["John 3:16", "For God so loved the world that he gave his one and only Son, that whoever believes in him shall not perish but have eternal life.", "For God so loved the world, that he gave his one and only Son, that whoever believes in him should not perish, but have eternal life."],
  forgive: ["Luke 23:34", "Father, forgive them, for they do not know what they are doing.", "Father, forgive them, for they don't know what they are doing."],
  finished: ["John 19:30", "It is finished.", "It is finished."],
  surely: ["Mark 15:39", "Surely this man was the Son of God!", "Truly this man was the Son of God!"],
  looking: ["Matthew 28:5", "Do not be afraid, for I know that you are looking for Jesus, who was crucified.", "Don't be afraid, for I know that you seek Jesus, who has been crucified."],
  risen: ["Matthew 28:6", "He is not here; he has risen, just as he said. Come and see the place where he lay.", "He is not here, for he has risen, just like he said. Come, see the place where the Lord was lying."],
  taken: ["John 20:13", "They have taken my Lord away, and I don't know where they have put him.", "They have taken away my Lord, and I don't know where they have laid him."],
  crying: ["John 20:15", "Woman, why are you crying? Who is it you are looking for?", "Woman, why are you weeping? Who are you looking for?"],
  mary: ["John 20:16", "Mary.", "Mary."],
  seen: ["John 20:18", "I have seen the Lord!", "I have seen the Lord!"],
  unless: ["John 20:25", "Unless I see the nail marks in his hands and put my finger where the nails were, and put my hand into his side, I will not believe.", "Unless I see in his hands the print of the nails, put my finger into the print of the nails, and put my hand into his side, I will not believe."],
  peace: ["John 20:26", "Peace be with you!", "Peace be to you."],
  stop: ["John 20:27", "Put your finger here; see my hands. Reach out your hand and put it into my side. Stop doubting and believe.", "Reach here your finger, and see my hands. Reach here your hand, and put it into my side. Don't be unbelieving, but believing."],
  mylord: ["John 20:28", "My Lord and my God!", "My Lord and my God!"],
  notseen: ["John 20:29", "Because you have seen me, you have believed; blessed are those who have not seen and yet have believed.", "Because you have seen me, you have believed. Blessed are those who have not seen, and have believed."],
  whoami: ["Matthew 16:15", "But what about you? Who do you say I am?", "But who do you say that I am?"],
  messiah: ["Matthew 16:16", "You are the Messiah, the Son of the living God.", "You are the Christ, the Son of the living God."],
  always: ["Matthew 28:20", "And surely I am with you always, to the very end of the age.", "Behold, I am with you always, even to the end of the age."]
};
const V = k => VERSE[k][BIBLE === "NIV" ? 1 : 2], refOf = k => `${VERSE[k][0]} ${BIBLE}`;
const REFS = new Map(Object.keys(VERSE).map(k => [V(k), refOf(k)])); // so any spoken line knows where it comes from
