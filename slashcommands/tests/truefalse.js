const d = require('discord.js');

const profile = require('../../db/profile')
const language = require('../../language')

const truefalse = require('../../json/truefalse.json')

let has_answered = true;
let answer = null;

module.exports = {
    data: new d.SlashCommandBuilder()
        .setName("trueorfalse")
        .setNameLocalizations({
            fr: "vraioufaux",
            nl: "waarofniet",
        })
        .setDescription("Gives a true or false question.")
        .setDescriptionLocalizations({
            fr: "Donne une question de vrai ou faux.",
            nl: "Geeft een waar of niet vraag.",
        }),

    async execute(interaction) {
        const { guild, user, member } = interaction
        const selectedLanguage = await language.guildLanguages[guild.id]

        if (!has_answered) {
            await interaction.reply({
                content: `${language(guild, "PREVIOUS_QUESTION_NOT_ANSWERED")}`,
                flags: d.MessageFlags.Ephemeral
            })
            return
        }

        has_answered = false;

        await interaction.deferReply()

        // Get a random question
        const qst = Math.floor(Math.random() * truefalse.questions.length)

        const trueFalseButtons = new d.ActionRowBuilder()
            .addComponents(
                new d.ButtonBuilder()
                    .setCustomId('true')
                    .setLabel(`${language(guild, "TRUE")}`)
                    .setStyle(d.ButtonStyle.Success),
                new d.ButtonBuilder()
                    .setCustomId('false')
                    .setLabel(`${language(guild, "FALSE")}`)
                    .setStyle(d.ButtonStyle.Danger)
            )

        await interaction.editReply({
            content: truefalse.questions[qst][`qst_${selectedLanguage}`],
            components: [trueFalseButtons],
        })

        const collector = interaction.channel.createMessageComponentCollector({
            filter: i => i.user.id === user.id,
            time: 30000 
        })

        collector.on('collect', async i => {
            if (i.customId === 'true' || i.customId === 'false') { 
                has_answered = true;

                answer = (i.customId === 'true') ? true : false

                if (truefalse.questions[qst]["answer"] === answer) {
                    await interaction.editReply({
                        content: `${user} ${language(guild, "WIN_XP")} 5 points! ${truefalse.questions[qst][`info_${selectedLanguage}`]}`,
                        components: []
                    })
                    profile.addxp(guild.id, user.id, 5)
                }
                else {
                    await interaction.editReply({
                        content: `${user} ${language(guild, "LOSE_XP")} 5 points. ${truefalse.questions[qst][`info_${selectedLanguage}`]}`,
                        components: []
                    })
                    profile.addxp(guild.id, user.id, -5)
                }
            }
        })

        collector.on('end', async collected => {
            if (!has_answered) {
                has_answered = true;
            }
            const trueFalseTranslation = (answer) ? language(guild, "TRUE") : language(guild, "FALSE");

            interaction.editReply({
                content: `${member}, ${language(guild, "QST_OUTDATED_1")} 3 ${language(guild, "QST_OUTDATED_2")} ${trueFalseTranslation}. \nInfo : ${truefalse.questions[qst][`info_${selectedLanguage}`]}`,
                components: [],
            })

            profile.addxp(guild.id, member.id, -3)
        })
    }
}